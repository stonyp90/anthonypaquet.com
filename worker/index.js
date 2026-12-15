// Serves the static export from ./out, guards the private /audit page with
// server-side password auth, redirects non-canonical custom domains
// (e.g. the apex) to CANONICAL_HOST, and picks the page language for visitors
// who land on the English root. *.workers.dev is left alone so previews keep
// working.
//
// Language: a French browser that opens / is sent to /fr/. Everyone else gets
// English. A choice made with the EN/FR switch (the `lang` cookie, or a
// ?lang=en|fr link) always wins over the browser, and /fr/ is never redirected,
// so an explicit URL is respected.

const LOCALES = ["en", "fr"];
const LANG_COOKIE = "lang";
const ONE_YEAR = 60 * 60 * 24 * 365;
const ENGLISH_ROOTS = new Set(["/", "/index.html"]);
const FRENCH_ROOTS = new Set(["/fr", "/fr/", "/fr/index.html"]);
const VARY = "Accept-Language, Cookie";

// The supported locale the browser ranks highest, or null when it names none.
export function preferredLocale(acceptLanguage) {
  if (!acceptLanguage) return null;
  const ranked = acceptLanguage
    .split(",")
    .map((part, index) => {
      const [tag, ...params] = part.trim().split(";");
      const q = params.map((p) => p.trim()).find((p) => p.startsWith("q="));
      const weight = q === undefined ? 1 : Number(q.slice(2));
      return { locale: tag.trim().toLowerCase().split("-")[0], weight, index };
    })
    .filter((entry) => entry.locale && Number.isFinite(entry.weight) && entry.weight > 0)
    .sort((a, b) => b.weight - a.weight || a.index - b.index);
  return ranked.find((entry) => LOCALES.includes(entry.locale))?.locale ?? null;
}

// The locale the visitor picked with the EN/FR switch, or null.
export function chosenLocale(cookieHeader) {
  const match = (cookieHeader ?? "").match(/(?:^|;\s*)lang=(en|fr)(?:;|$)/);
  return match ? match[1] : null;
}

function languageRedirect(target, extraHeaders = {}) {
  return new Response(null, {
    status: 302,
    headers: { Location: target, Vary: VARY, "Cache-Control": "private, no-store", ...extraHeaders },
  });
}

/* ---- /audit : page privée, authentification côté serveur ------------------
   Le contenu d'audit n'existe dans aucun fichier statique public : il est
   servi uniquement par ce Worker, après authentification. Sans session
   valide, toute route /audit* répond 401 avec un formulaire générique qui
   ne contient aucun détail d'audit.

   Secrets Cloudflare requis (jamais dans le code, jamais journalisés) :
   - AUDIT_PASSWORD_HASH : pbkdf2-sha256$100000$<sel b64>$<hash b64>
     Généré par scripts/audit-password-hash.mjs, mot de passe lu sur stdin.
   - AUDIT_SESSION_SECRET : chaîne aléatoire d'au moins 32 caractères,
     signe les cookies de session (HMAC-SHA256).
   Si un secret manque ou est invalide, l'accès reste fermé (fail closed).
   Les tentatives de connexion sont limitées par le binding
   AUDIT_LOGIN_LIMITER (voir wrangler.json / wrangler.jsonc). */

const AUDIT_COOKIE = "audit_session";
const AUDIT_SESSION_SECONDS = 12 * 60 * 60;
const AUDIT_HEADERS = {
  "Cache-Control": "private, no-store",
  "Content-Type": "text/html; charset=utf-8",
  "Content-Security-Policy":
    "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
  "X-Robots-Tag": "noindex, nofollow",
};

const encoder = new TextEncoder();

function b64urlEncode(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}

function b64Decode(value) {
  const normalized = value.replaceAll("-", "+").replaceAll("_", "/");
  const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=");
  const binary = atob(padded);
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

function timingSafeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

async function verifyAuditPassword(password, stored) {
  try {
    const [scheme, iterationsText, saltB64, hashB64] = String(stored ?? "").split("$");
    const iterations = Number(iterationsText);
    // Workers caps PBKDF2 at 100 000 iterations; refuse anything weaker.
    if (scheme !== "pbkdf2-sha256" || iterations !== 100000 || !saltB64 || !hashB64) return false;
    const expected = b64Decode(hashB64);
    if (expected.length !== 32) return false;
    const key = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveBits"]);
    const derived = new Uint8Array(
      await crypto.subtle.deriveBits(
        { name: "PBKDF2", hash: "SHA-256", salt: b64Decode(saltB64), iterations },
        key,
        256,
      ),
    );
    return timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

async function auditSessionSignature(payload, secret) {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(payload));
  return new Uint8Array(signature);
}

function auditSecretsReady(env) {
  return (
    typeof env.AUDIT_PASSWORD_HASH === "string" &&
    env.AUDIT_PASSWORD_HASH.startsWith("pbkdf2-sha256$100000$") &&
    typeof env.AUDIT_SESSION_SECRET === "string" &&
    env.AUDIT_SESSION_SECRET.length >= 32
  );
}

async function hasValidAuditSession(request, env) {
  if (!auditSecretsReady(env)) return false;
  const match = (request.headers.get("Cookie") ?? "").match(
    new RegExp(`(?:^|;\\s*)${AUDIT_COOKIE}=([A-Za-z0-9._-]+)(?:;|$)`),
  );
  if (!match) return false;
  const [version, expiryText, nonce, signatureB64, ...rest] = match[1].split(".");
  if (version !== "v1" || rest.length > 0 || !nonce || !signatureB64) return false;
  const expiry = Number(expiryText);
  if (!Number.isFinite(expiry) || expiry * 1000 <= Date.now()) return false;
  try {
    const expected = await auditSessionSignature(`v1.${expiryText}.${nonce}`, env.AUDIT_SESSION_SECRET);
    return timingSafeEqual(b64Decode(signatureB64), expected);
  } catch {
    return false;
  }
}

function auditPage(title, body) {
  return `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>${title}</title>
<style>
  body{margin:0;min-height:100vh;display:grid;place-items:center;background:#070716;color:#f4f2ff;
    font-family:ui-sans-system,system-ui,-apple-system,"Segoe UI",sans-serif;padding:24px;box-sizing:border-box}
  main{width:min(680px,100%);background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.14);
    border-radius:24px;padding:32px;box-sizing:border-box}
  h1{margin:0 0 12px;font-size:30px;line-height:1.15}
  p{color:#c3c7ea;line-height:1.6}
  label{display:block;font-weight:700;margin:20px 0 8px}
  input{width:100%;box-sizing:border-box;padding:14px 16px;border-radius:12px;border:1px solid rgba(255,255,255,.25);
    background:#0a0d28;color:#fff;font-size:17px}
  button{margin-top:18px;padding:13px 24px;border:0;border-radius:999px;background:#7c3aed;color:#fff;
    font-size:16px;font-weight:800;cursor:pointer}
  .error{color:#fca5a5;font-weight:700}
  ul{line-height:1.9;color:#d3d6f2;padding-left:20px}
  .note{font-size:14px;color:#9aa1c7}
</style>
</head>
<body><main>${body}</main></body>
</html>`;
}

function auditLoginResponse(error = "") {
  // Generic on purpose: no audit detail, no hint about configuration.
  return new Response(
    auditPage(
      "Accès privé",
      `<h1>Accès privé</h1>
       <p>Cette page demande un mot de passe.</p>
       ${error ? `<p class="error">${error}</p>` : ""}
       <form method="post" action="/audit/login">
         <label for="password">Mot de passe</label>
         <input id="password" name="password" type="password" autocomplete="current-password"
                maxlength="256" required autofocus>
         <button type="submit">Entrer</button>
       </form>`,
    ),
    { status: 401, headers: AUDIT_HEADERS },
  );
}

function auditContentResponse() {
  // Redacted status only, as last verified on 14 Dec 2026. No address, no
  // device identifier, no network name, no map pin, no credential.
  const rows = [
    ["UPnP", "Fermé"],
    ["DLNA", "Off"],
    ["Redirection de port", "Aucune"],
    ["Réseau invité", "Fermé"],
    ["DMZ", "Fermé"],
    ["DDNS", "Fermé"],
    ["SIP ALG", "Fermé"],
    ["Streaming relay", "Aucun trouvé"],
    ["WPS", "En sécurisation, vérification en attente"],
  ]
    .map(([label, value]) => `<li><strong>${label}</strong> : ${value}</li>`)
    .join("");
  return new Response(
    auditPage(
      "Audit réseau maison",
      `<h1>Audit réseau maison</h1>
       <p>Statut expurgé, dernier relevé vérifié le 14 décembre 2026.
          Les détails privés restent dans l'audit privé, jamais sur cette page.</p>
       <ul>${rows}</ul>
       <p class="note">Surveillance quotidienne de l'audit privé, alarmes sur les trous de couverture
          et sur tout audit retiré.</p>
       <form method="post" action="/audit/logout">
         <button type="submit">Fermer la session</button>
       </form>`,
    ),
    { status: 200, headers: AUDIT_HEADERS },
  );
}

function sameOrigin(request, url) {
  const origin = request.headers.get("Origin");
  if (!origin) return true;
  try {
    return new URL(origin).host === url.host;
  } catch {
    return false;
  }
}

async function handleAudit(request, env, url) {
  const path = url.pathname;

  if (path === "/audit/login") {
    if (request.method !== "POST") {
      return new Response(null, { status: 405, headers: { ...AUDIT_HEADERS, Allow: "POST" } });
    }
    if (!sameOrigin(request, url)) return auditLoginResponse("Demande refusée.");
    if (!auditSecretsReady(env) || !env.AUDIT_LOGIN_LIMITER) return auditLoginResponse("Accès refusé.");

    // Rate limit before any password work, keyed by a hash of the client IP
    // so the raw address is never used as a limiter key.
    const clientIp = request.headers.get("CF-Connecting-IP") ?? "unknown";
    const ipHash = new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(clientIp)));
    const { success } = await env.AUDIT_LOGIN_LIMITER.limit({ key: `audit-login:${b64urlEncode(ipHash)}` });
    if (!success) {
      return new Response(auditPage("Trop de tentatives", "<h1>Trop de tentatives</h1><p>Réessaie dans une minute.</p>"), {
        status: 429,
        headers: { ...AUDIT_HEADERS, "Retry-After": "60" },
      });
    }

    const length = Number(request.headers.get("Content-Length") ?? 0);
    if (length > 4096) return auditLoginResponse("Accès refusé.");
    let password = "";
    try {
      const form = await request.formData();
      password = String(form.get("password") ?? "");
    } catch {
      return auditLoginResponse("Accès refusé.");
    }
    if (!password || password.length > 256) return auditLoginResponse("Accès refusé.");
    // The password is only ever compared against the stored hash here.
    // It is never logged, echoed, or stored.
    if (!(await verifyAuditPassword(password, env.AUDIT_PASSWORD_HASH))) {
      return auditLoginResponse("Mot de passe refusé.");
    }

    const expiry = Math.floor(Date.now() / 1000) + AUDIT_SESSION_SECONDS;
    const nonce = b64urlEncode(crypto.getRandomValues(new Uint8Array(16)));
    const payload = `v1.${expiry}.${nonce}`;
    const signature = b64urlEncode(await auditSessionSignature(payload, env.AUDIT_SESSION_SECRET));
    const secure = url.protocol === "https:" ? "; Secure" : "";
    return new Response(null, {
      status: 303,
      headers: {
        ...AUDIT_HEADERS,
        Location: "/audit/",
        "Set-Cookie":
          `${AUDIT_COOKIE}=${payload}.${signature}; Path=/audit; Max-Age=${AUDIT_SESSION_SECONDS}; ` +
          `HttpOnly; SameSite=Strict${secure}`,
      },
    });
  }

  if (path === "/audit/logout") {
    if (request.method !== "POST") {
      return new Response(null, { status: 405, headers: { ...AUDIT_HEADERS, Allow: "POST" } });
    }
    if (!sameOrigin(request, url)) return auditLoginResponse("Demande refusée.");
    const secure = url.protocol === "https:" ? "; Secure" : "";
    return new Response(null, {
      status: 303,
      headers: {
        ...AUDIT_HEADERS,
        Location: "/audit/",
        "Set-Cookie": `${AUDIT_COOKIE}=; Path=/audit; Max-Age=0; HttpOnly; SameSite=Strict${secure}`,
      },
    });
  }

  // Every other /audit* route: 401 without a valid session, whatever the
  // sub-path, so nothing about the content leaks. Authenticated, only the
  // page itself exists.
  if (!(await hasValidAuditSession(request, env))) return auditLoginResponse();
  if ((path === "/audit" || path === "/audit/") && (request.method === "GET" || request.method === "HEAD")) {
    return auditContentResponse();
  }
  return new Response(auditPage("Introuvable", "<h1>Introuvable</h1>"), { status: 404, headers: AUDIT_HEADERS });
}


export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const canonical = env.CANONICAL_HOST;
    if (canonical && url.hostname !== canonical && !url.hostname.endsWith(".workers.dev")) {
      url.hostname = canonical;
      url.protocol = "https:";
      return Response.redirect(url.toString(), 301);
    }

    const readable = request.method === "GET" || request.method === "HEAD";
    const isEnglishRoot = ENGLISH_ROOTS.has(url.pathname);
    const isFrenchRoot = FRENCH_ROOTS.has(url.pathname);

    // ?lang=en|fr on either home page records the choice, then lands on that
    // language's home page with a clean URL.
    const requested = url.searchParams.get(LANG_COOKIE);
    if (readable && (isEnglishRoot || isFrenchRoot) && LOCALES.includes(requested)) {
      url.searchParams.delete(LANG_COOKIE);
      url.pathname = requested === "fr" ? "/fr/" : "/";
      const secure = url.protocol === "https:" ? "; Secure" : "";
      return languageRedirect(url.toString(), {
        "Set-Cookie": `${LANG_COOKIE}=${requested}; Path=/; Max-Age=${ONE_YEAR}; SameSite=Lax${secure}`,
      });
    }

    if (readable && isEnglishRoot) {
      const locale =
        chosenLocale(request.headers.get("Cookie")) ??
        preferredLocale(request.headers.get("Accept-Language")) ??
        "en";
      if (locale === "fr") {
        url.pathname = "/fr/";
        return languageRedirect(url.toString());
      }
      const response = await env.ASSETS.fetch(request);
      const headers = new Headers(response.headers);
      headers.append("Vary", VARY);
      return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
    }

    // /audit is private again (Anthony, 15 Dec 2026): server-side password
    // auth in handleAudit above. The route is listed in run_worker_first so
    // the Worker always answers before any static asset. The old visitor
    // beacon endpoint stays gone.
    if (url.pathname === "/audit" || url.pathname.startsWith("/audit/")) {
      return handleAudit(request, env, url);
    }
    if (url.pathname === "/__audit-visit") {
      const notFound = await env.ASSETS.fetch(new Request(new URL("/404/", url), request));
      const headers = new Headers(notFound.headers);
      headers.set("Cache-Control", "private, no-store");
      headers.delete("Location");
      return new Response(notFound.body, { status: 404, statusText: "Not Found", headers });
    }

    return env.ASSETS.fetch(request);
  },
};
