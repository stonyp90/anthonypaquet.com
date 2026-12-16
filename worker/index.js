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
    "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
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
  body{margin:0;min-height:100vh;display:grid;place-items:start center;background:#070716;color:#f4f2ff;
    font-family:ui-sans-system,system-ui,-apple-system,"Segoe UI",sans-serif;padding:24px;box-sizing:border-box}
  main{width:min(1180px,100%);background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.14);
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
  .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(285px,1fr));gap:14px;margin:18px 0}
  .card{background:rgba(255,255,255,.045);border:1px solid rgba(255,255,255,.13);border-radius:16px;padding:16px}
  .card h3{margin:0 0 8px;font-size:18px;line-height:1.25}
  .card p{margin:6px 0;font-size:14px}
  .tag{display:inline-block;padding:3px 9px;border-radius:999px;font-size:12px;font-weight:800;margin-bottom:10px}
  .wifi{background:#164e63;color:#a5f3fc}.autre{background:#713f12;color:#fde68a}
  a{color:#c4b5fd;font-weight:700}
  h2{margin:30px 0 8px;font-size:23px}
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

const AUDIT_PINS = [
  [
    "wifi",
    "Mac",
    "Connecté le 16 déc. 2026",
    "début inconnu → 2026-12-16",
    "Wi-Fi, WPA2 (29 nov.), WPA3-SAE (11 déc.), DHCP, DNS, AirPlay, Tailscale/WireGuard",
    "Québec (approx.)",
    "Appareil ou service connu au domicile; aucun GPS",
    "élevée pour la ville, nulle pour l'adresse",
    10,
    ""
  ],
  [
    "wifi",
    "Pixel 10a",
    "Connecté le 16 déc. 2026",
    "début inconnu → 2026-12-16",
    "Wi-Fi, WPA, DHCP, DNS, Cast, Tailscale/WireGuard, Cellulaire 5G (hors Wi-Fi, 29 nov.)",
    "Québec (approx.)",
    "Appareil ou service connu au domicile; aucun GPS",
    "élevée pour la ville, nulle pour l'adresse",
    10,
    ""
  ],
  [
    "wifi",
    "Samsung TV",
    "Connecté le 16 déc. 2026",
    "début inconnu → 2026-12-16",
    "Wi-Fi, WPA, DHCP, AirPlay, Cast (récepteur intégré)",
    "Québec (approx.)",
    "Appareil ou service connu au domicile; aucun GPS",
    "élevée pour la ville, nulle pour l'adresse",
    10,
    ""
  ],
  [
    "wifi",
    "ThinkPad Windows",
    "Déconnecté connu",
    "début inconnu → 2026-11-30",
    "Wi-Fi, WPA, DHCP, Tailscale/WireGuard",
    "Québec (approx.)",
    "Appareil ou service connu au domicile; aucun GPS",
    "élevée pour la ville, nulle pour l'adresse",
    10,
    ""
  ],
  [
    "wifi",
    "Roku",
    "Déconnecté connu",
    "début inconnu → 2026-11-30",
    "Wi-Fi, WPA, DHCP",
    "Québec (approx.)",
    "Appareil ou service connu au domicile; aucun GPS",
    "élevée pour la ville, nulle pour l'adresse",
    10,
    ""
  ],
  [
    "wifi",
    "Bb-chats — inconnu",
    "Déconnecté le 16 déc. 2026, surveillance active",
    "début inconnu → 2026-12-16 (déconnecté)",
    "Wi-Fi, WPA, IP statique configurée sur l’appareil",
    "Québec (approx.)",
    "Nom vu dans l’administration du routeur au domicile; aucun GPS",
    "élevée pour la ville, nulle pour l'adresse",
    10,
    "Part estimée de 22,37 % de l’upload sur 30 jours selon Bell; aucun volume, destination ou date exacte. Anthony ne reconnaît pas cet appareil."
  ],
  [
    "wifi",
    "Galaxy A23 5G UW — inconnu",
    "Déconnecté le 16 déc. 2026",
    "début inconnu → 2026-12-16 (déconnecté)",
    "Wi-Fi, WPA, DHCP",
    "Québec (approx.)",
    "Appareil ou service connu au domicile; aucun GPS",
    "élevée pour la ville, nulle pour l'adresse",
    10,
    "Part estimée de 0,17 % de l’upload sur 30 jours; propriétaire inconnu."
  ],
  [
    "wifi",
    "iPhone — inconnu",
    "Déconnecté le 16 déc. 2026",
    "début inconnu → 2026-12-16 (déconnecté)",
    "Wi-Fi, WPA, DHCP",
    "Québec (approx.)",
    "Appareil ou service connu au domicile; aucun GPS",
    "élevée pour la ville, nulle pour l'adresse",
    10,
    "Part estimée de 0,06 % de l’upload sur 30 jours; modèle et propriétaire inconnus."
  ],
  [
    "wifi",
    "Blink Sync Module 2 — jamais connecté",
    "Jamais connecté, échecs seulement",
    "2026-11-18 → 2026-11-29",
    "Wi-Fi (tentatives échouées), WPA (échec d'authentification)",
    "Québec (approx.)",
    "Appareil ou service connu au domicile; aucun GPS",
    "élevée pour la ville, nulle pour l'adresse",
    10,
    "Tentatives échouées les 18, 27 et 29 nov.; identifié le 2 déc."
  ],
  [
    "wifi",
    "Traces Wi-Fi randomisées regroupées (17 adresses)",
    "trace historique regroupee",
    "2026-09-23 → 2026-11-29",
    "Wi-Fi, WPA, DHCP",
    "Québec (approx.)",
    "Logs du modem et traces Wi-Fi/DHCP au domicile; aucun GPS",
    "élevée pour la ville, faible pour l'attribution",
    10,
    "1 699 mentions dans les logs du 23 sept. au 29 nov.; attribution par appareil impossible."
  ],
  [
    "wifi",
    "Traces Wi-Fi à adresse fixe non attribuées (10 adresses)",
    "trace historique regroupee",
    "2026-09-23 → 2026-11-29",
    "Wi-Fi, WPA, DHCP",
    "Québec (approx.)",
    "Logs du modem et traces Wi-Fi/DHCP au domicile; aucun GPS",
    "élevée pour la ville, faible pour l'attribution",
    10,
    "4 716 mentions non attribuées dans les logs du 23 sept. au 29 nov.; attribution impossible."
  ],
  [
    "wifi",
    "Réseau invité — fermé",
    "ferme verifie 2026-12-14",
    "2026-11-29 → 2026-12-14",
    "Wi-Fi, WPA3 (réseau invité créé le 1er déc. 2026)",
    "Québec (approx.)",
    "Appareil ou service connu au domicile; aucun GPS",
    "élevée pour la ville, nulle pour l'adresse",
    10,
    ""
  ],
  [
    "wifi",
    "R500-U — inconnu",
    "Déconnecté le 16 déc. 2026",
    "Dates inconnues → 2026-12-16 (déconnecté)",
    "Wi-Fi, WPA, DHCP",
    "Québec (approx.)",
    "Nom vu dans l’administration du routeur au domicile; aucun GPS",
    "Élevée pour la ville, faible pour l’identification",
    10,
    "Part estimée de 0,03 % de l’upload sur 30 jours. Tablette Android JUEDUR R500 U plausible, non prouvée."
  ],
  [
    "autre",
    "Passerelle — services du réseau local",
    "actif dernier releve 2026-12-11",
    "2026-09-23 → 2026-12-11",
    "DHCP, DNS (automatique, fournisseur), SMB, HTTP/HTTPS (admin locale)",
    "Québec (approx.)",
    "Appareil ou service connu au domicile; aucun GPS",
    "élevée pour la ville, nulle pour l'adresse",
    10,
    ""
  ],
  [
    "autre",
    "UPnP et DLNA — fermés",
    "ferme verifie 2026-12-14",
    "2026-09-23 → 2026-12-14",
    "UPnP/SSDP, DLNA",
    "Québec (approx.)",
    "Appareil ou service connu au domicile; aucun GPS",
    "élevée pour la ville, nulle pour l'adresse",
    10,
    ""
  ],
  [
    "autre",
    "Gestion fournisseur TR-069",
    "actif normal fournisseur",
    "2026-09-23 → 2026-11-29",
    "TR-069/CWMP",
    "Québec (approx.)",
    "Logs du modem et traces Wi-Fi/DHCP au domicile; aucun GPS",
    "faible — serveur non localisé",
    100,
    "314 événements de gestion fournisseur; serveur non localisé."
  ],
  [
    "autre",
    "Réseau privé maillé — relais New York",
    "historique dernier forward retire 2026-12-14",
    "2026-11-29 → 2026-12-14",
    "Tailscale/WireGuard, DERP (relais chiffré)",
    "New York (approx.)",
    "relais DERP du réseau maillé observé et nommé par sa ville le 29 nov. 2026; géolocalisation au niveau de la ville du relais, aucun GPS",
    "moyenne-élevée pour la ville du relais",
    25,
    "Relais chiffré observé; ce n’est pas un appareil de la maison."
  ],
  [
    "autre",
    "Relais maillé mesuré — Toronto",
    "mesure seulement",
    "2026-11-29 → 2026-11-29",
    "DERP (mesure de latence)",
    "Toronto (approx.)",
    "diagnostic du réseau maillé : relais nommé par sa ville et latence mesurée le 29 nov. 2026; mesure de proximité seulement, pas preuve de trafic relayé; aucun GPS",
    "moyenne pour la ville du relais mesuré",
    25,
    "Mesure de latence seulement; pas une preuve de trafic relayé."
  ],
  [
    "autre",
    "Diffusion AirPlay",
    "historique",
    "2026-11-29 → 2026-12-02",
    "AirPlay, mDNS (impliqué, non mesuré directement)",
    "Québec (approx.)",
    "Appareil ou service connu au domicile; aucun GPS",
    "élevée pour la ville, nulle pour l'adresse",
    10,
    ""
  ],
  [
    "autre",
    "Diffusion Cast",
    "historique partiellement resolu",
    "2026-12-02 → 2026-12-02",
    "Cast, mDNS (impliqué, non mesuré directement)",
    "Québec (approx.)",
    "Appareil ou service connu au domicile; aucun GPS",
    "élevée pour la ville, nulle pour l'adresse",
    10,
    ""
  ],
  [
    "autre",
    "Enceintes Bluetooth du salon",
    "historique",
    "2026-12-02 → 2026-12-02",
    "Bluetooth",
    "Québec (approx.)",
    "Appareil ou service connu au domicile; aucun GPS",
    "élevée pour la ville, nulle pour l'adresse",
    10,
    ""
  ],
  [
    "autre",
    "Surfaces fermées ou jamais utilisées",
    "ferme ou jamais utilise",
    "2026-09-23 → 2026-12-14",
    "WPS (jamais utilisé dans les logs), DMZ (jamais assignée), DDNS (désactivé), SIP ALG (désactivé)",
    "Québec (approx.)",
    "Appareil ou service connu au domicile; aucun GPS",
    "élevée pour la ville, nulle pour l'adresse",
    10,
    ""
  ],
  [
    "autre",
    "Filaire Ethernet — rien de branché",
    "aucun appareil",
    "2026-11-29 → 2026-11-29",
    "Ethernet (aucun lien)",
    "Québec (approx.)",
    "Appareil ou service connu au domicile; aucun GPS",
    "élevée pour la ville, nulle pour l'adresse",
    10,
    ""
  ],
  [
    "autre",
    "Machine virtuelle Muse du réseau maillé",
    "historique emplacement inconnu",
    "2026-11-30 → 2026-11-30",
    "Tailscale/WireGuard",
    "Québec (approx.)",
    "step back : pair du réseau maillé relevé le 30 nov. 2026, emplacement physique et adresse publique non documentés; pin symbolique à Québec, pas une estimation de la machine",
    "faible — emplacement inconnu",
    100,
    "Emplacement physique inconnu; pin symbolique seulement."
  ],
  [
    "autre",
    "Cellulaire du téléphone principal",
    "historique",
    "2026-11-29 → 2026-11-29",
    "Cellulaire 5G",
    "Québec (approx.)",
    "appareil connu observé au domicile le 29 nov. 2026 quand le Wi-Fi était coupé; aucune géolocalisation cellulaire ni GPS; ville seulement",
    "moyenne pour la ville",
    15,
    ""
  ]
];


// Carte temps réel, positions améliorées par protocole (16 déc. 2026) :
// aucun GPS d'appareil n'est prouvé (0/25) et aucune adresse exacte n'est
// affichée. Tous les pins du domicile partagent donc le même centre
// approximatif du secteur Les Rivières (46.83055, -71.30556) avec un rayon
// d'incertitude; leur décalage sur la carte est purement schématique, rangé
// en anneaux par famille de protocole, jamais une coordonnée mesurée.
// Seuls les relais maillés portent des coordonnées de ville approximatives.
// TR-069 et la machine virtuelle : coordonnées inconnues, marquées telles.
const AUDIT_MAP_CENTER = [46.83055, -71.30556];
const AUDIT_PROTOCOL_RINGS = [
  ["wifi", "Wi-Fi / WPA / DHCP", 78],
  ["diffusion", "Diffusion locale (AirPlay, Cast, Bluetooth, mDNS)", 128],
  ["lan", "Services du réseau local (DNS, SMB, UPnP, DLNA, Ethernet)", 172],
  ["maille", "Maillé et gestion (Tailscale, DERP, TR-069)", 214],
  ["cellulaire", "Cellulaire", 246],
];
const AUDIT_RELAY_COORDS = {
  "Réseau privé maillé — relais New York": [40.7128, -74.006],
  "Relais maillé mesuré — Toronto": [43.6532, -79.3832],
};
const AUDIT_UNKNOWN_COORDS = new Set([
  "Gestion fournisseur TR-069",
  "Machine virtuelle Muse du réseau maillé",
]);

function auditProtocolGroup(pin) {
  const [category, label, , , protocols] = pin;
  if (category === "wifi") return "wifi";
  if (/AirPlay|Cast|Bluetooth/.test(label)) return "diffusion";
  if (/Cellulaire/.test(protocols)) return "cellulaire";
  if (/Tailscale|DERP|TR-069/.test(protocols)) return "maille";
  return "lan";
}

function auditPinStatus(pin) {
  const [, label, status] = pin;
  if (AUDIT_RELAY_COORDS[label]) return "relais";
  if (/inconnu/i.test(label)) return "inconnu";
  if (/^Connecté/.test(status)) return "connecte";
  if (/ferme|jamais|aucun/i.test(status)) return "ferme";
  if (/trace|historique/i.test(status)) return "trace";
  return "connu";
}

// Position schématique déterministe : anneau du protocole, angle réparti
// dans l'anneau. Ne représente ni une pièce, ni un voisin, ni un GPS.
function auditMapPositions() {
  const byGroup = new Map(AUDIT_PROTOCOL_RINGS.map(([group]) => [group, []]));
  AUDIT_PINS.forEach((pin, index) => byGroup.get(auditProtocolGroup(pin)).push(index));
  const positions = new Array(AUDIT_PINS.length);
  for (const [group, , ringRadius] of AUDIT_PROTOCOL_RINGS) {
    const members = byGroup.get(group);
    members.forEach((pinIndex, slot) => {
      const angle = (slot / Math.max(members.length, 1)) * Math.PI * 2 - Math.PI / 2;
      positions[pinIndex] = {
        group,
        x: 450 + Math.cos(angle) * ringRadius,
        y: 300 + Math.sin(angle) * ringRadius,
      };
    });
  }
  return positions;
}

const AUDIT_LIVE_SNAPSHOT = {
  releve: "2026-12-16",
  connectes: ["Mac", "Pixel-10a", "Samsung TV"],
  invites: 0,
  inconnus_deconnectes: ["Bb-chats", "R500-U", "Galaxy-A23-5G-UW", "iPhone"],
  bb_chats: { etat: "déconnecté, sous surveillance aux 30 s depuis le 16 déc. 2026 05:23 EST", part_upload_30j_pct: 22.37 },
  gps_prouve: "0/25",
  locations_exactes_prouvees: "0/25",
  location_exacte_bb_chats: "inconnue — non prouvée",
  position: "centre approximatif du secteur Les Rivières 46.83055, -71.30556; pins schématiques par protocole; aucun GPS",
};

function auditMapSvg() {
  const colors = { connecte: "#34d399", inconnu: "#f87171", connu: "#93c5fd", trace: "#a78bfa", ferme: "#64748b", relais: "#fbbf24" };
  const positions = auditMapPositions();
  const rings = AUDIT_PROTOCOL_RINGS.map(([, label, radius]) =>
    `<circle cx="450" cy="300" r="${radius}" fill="none" stroke="#26304f" stroke-dasharray="5 6"/>
     <text x="458" y="${300 - radius + 14}" fill="#7c86b8" font-size="11">${label}</text>`,
  ).join("");
  const dots = AUDIT_PINS.map((pin, index) => {
    const [, label, status, period, protocols, , , confidence, radiusKm] = pin;
    const { x, y } = positions[index];
    const state = auditPinStatus(pin);
    const coords = AUDIT_RELAY_COORDS[label]
      ? `ville du relais approx. ${AUDIT_RELAY_COORDS[label].join(", ")}`
      : AUDIT_UNKNOWN_COORDS.has(label)
        ? "coordonnées inconnues"
        : `centre secteur approx. ${AUDIT_MAP_CENTER.join(", ")}, rayon ${radiusKm} km`;
    return `<g><circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${state === "inconnu" ? 13 : 11}" fill="${colors[state]}"><title>${index + 1}. ${label} — ${status} — ${period} — ${protocols} — ${coords} — confiance : ${confidence} — location exacte inconnue — non prouvée · pin schématique, aucun GPS</title></circle><text x="${x.toFixed(0)}" y="${(y + 4).toFixed(0)}" fill="#0a0d28" font-size="11" font-weight="800" text-anchor="middle">${index + 1}</text></g>`;
  }).join("");
  const rows = AUDIT_PINS.map((pin, index) => {
    const [, label, status, period, protocols, , , confidence, radiusKm] = pin;
    const groupLabel = AUDIT_PROTOCOL_RINGS.find(([group]) => group === auditProtocolGroup(pin))[1];
    const coords = AUDIT_RELAY_COORDS[label]
      ? `${AUDIT_RELAY_COORDS[label].join(", ")} (ville du relais, approx.)`
      : AUDIT_UNKNOWN_COORDS.has(label)
        ? "inconnues"
        : `${AUDIT_MAP_CENTER.join(", ")} (centre du secteur, approx.)`;
    return `<tr><td>${index + 1}</td><td><strong>${label}</strong><br>${status}</td><td>${groupLabel}<br><span class="note">${protocols}</span></td><td>${period}</td><td><strong>Inconnue — non prouvée</strong></td><td>${coords}<br><span class="note">rayon ${radiusKm} km · confiance : ${confidence}</span></td></tr>`;
  }).join("");
  return `<svg viewBox="0 0 900 600" role="img" aria-label="Carte schématique des appareils par protocole, secteur Les Rivières, aucun GPS prouvé" style="width:100%;height:auto;background:#0a0d28;border-radius:16px">
    ${rings}
    <circle cx="450" cy="300" r="5" fill="#f4f2ff"><title>Centre approximatif du secteur Les Rivières 46.83055, -71.30556</title></circle>
    <text x="462" y="304" fill="#f4f2ff" font-size="12">Les Rivières 46.83055, -71.30556 (approx.)</text>
    ${dots}
    <text x="16" y="582" fill="#9aa1c7" font-size="12">Anneaux = famille de protocole · décalage schématique seulement · GPS prouvé 0/25 · aucune adresse exacte · relais New York et Toronto hors échelle</text>
  </svg>
  <p class="note">Vert connecté le 16 déc. · rouge inconnu déconnecté · bleu connu · mauve trace · gris fermé · jaune relais. Survoler un pin donne statut, dates, protocoles, location exacte inconnue, coordonnées approximatives et confiance.</p>
  <div style="overflow-x:auto"><table style="border-collapse:collapse;width:100%;font-size:13px">
  <thead><tr><th align="left">#</th><th align="left">Appareil</th><th align="left">Protocole</th><th align="left">Dates prouvées</th><th align="left">Location exacte</th><th align="left">Position approximative</th></tr></thead>
  <tbody>${rows}</tbody></table></div>`;
}

function auditDatesSection() {
  const rows = [
    ["23 sept. → 29 nov. 2026", "Journaux routeur", "28 adresses matérielles, 6 606 mentions; 17 randomisées probables, 11 fixes", "Attribution par appareil inconnue pour les traces regroupées"],
    ["29 nov. 2026", "Protocoles", "WPA2 relevé, AirPlay/Cast/Bluetooth, cellulaire 5G", "Heures exactes inconnues"],
    ["1er déc. 2026", "Réseau invité", "Réseau invité WPA3 créé, fermé ensuite", "Qui l'a utilisé : inconnu"],
    ["4 déc. 2026", "Modem", "Réinitialisation du modem Bell", "Continuité des journaux inconnue"],
    ["11 déc. 2026", "Protocoles", "WPA3-SAE relevé; ports LAN 53/80/443/445 ouverts, 22/23 fermés", "État avant/après ponctuel seulement"],
    ["14 déc. 2026", "Routeur", "UPnP, DLNA, DMZ, DDNS, SIP ALG, invité fermés; aucune redirection; Bb-chats déjà déconnecté", "WPS non vérifié fermé"],
    ["17 nov. → 16 déc. 2026", "Usage 30 jours (upload estimé Bell)", "Mac 69,01 % · Bb-chats 22,37 % · Pixel-10a 6,31 % · Samsung 2,05 % · Galaxy 0,17 % · iPhone 0,06 % · R500-U 0,03 %", "Usage par jour inconnu; download non suivi par Bell; volumes et destinations inconnus"],
    ["16 déc. 2026, au plus tard 04:47 EST", "Connexions", "Connectés : Mac, Pixel-10a, Samsung TV, invités 0. Déconnectés inconnus : Bb-chats, R500-U, Galaxy-A23-5G-UW, iPhone", "Dates exactes de connexion/déconnexion inconnues"],
    ["16 déc. 2026 05:23 EST", "Surveillance", "Surveillance Bb-chats aux 30 s active et prouvée sur le Mac; aucune reconnexion constatée au relevé", "Destinations passées impossibles à prouver avec Bell"],
    ["16 déc. 2026", "Preuves", "Captures routeur avec empreintes SHA-256, audit complet, dossier PDF, carte 25 pins", "Propriétaire et type de Bb-chats inconnus; aucune intrusion prouvée"],
  ].map(([d, t, f, u]) => `<tr><td>${d}</td><td><strong>${t}</strong></td><td>${f}</td><td>${u}</td></tr>`).join("");
  return `<h2>Dates, usage, connexions, protocoles, preuves</h2>
  <div style="overflow-x:auto"><table style="border-collapse:collapse;width:100%;font-size:14px">
  <thead><tr><th align="left">Date</th><th align="left">Sujet</th><th align="left">Prouvé</th><th align="left">Inconnu marqué</th></tr></thead>
  <tbody>${rows}</tbody></table></div>`;
}

function auditPinCard(pin) {
  const [category, label, status, period, protocols, location, method, confidence, radius, note] = pin;
  const mapQuery = encodeURIComponent(location.replace(' (approx.)', ''));
  return `<article class="card">
    <span class="tag ${category}">${category === "wifi" ? "Wi-Fi" : "Autre protocole"}</span>
    <h3>${label}</h3>
    <p><strong>Statut :</strong> ${status}</p>
    <p><strong>Période prouvée :</strong> ${period}</p>
    <p><strong>Protocoles :</strong> ${protocols}</p>
    <p><strong>Location exacte :</strong> inconnue — non prouvée</p>
    <p><strong>Zone approximative :</strong> ${location}, rayon approximatif ${radius} km</p>
    <p><strong>Méthode :</strong> ${method}</p>
    <p><strong>Confiance :</strong> ${confidence}</p>
    ${note ? `<p>${note}</p>` : ""}
    <p><a href="https://www.google.com/maps/search/?api=1&query=${mapQuery}" target="_blank" rel="noopener noreferrer">Ouvrir la zone approximative dans Google Maps</a></p>
  </article>`;
}

function auditContentResponse() {
  // Authenticated, sanitized history only. No civic address, hardware
  // identifier, private address, network name, topology or credential.
  const rows = [
    ["UPnP", "Fermé au dernier relevé du 14 décembre"],
    ["DLNA", "Off au dernier relevé du 14 décembre"],
    ["Redirection de port", "Aucune au dernier relevé du 14 décembre"],
    ["Réseau invité", "Fermé au dernier relevé du 14 décembre"],
    ["DMZ", "Fermé au dernier relevé du 14 décembre"],
    ["DDNS", "Fermé au dernier relevé du 14 décembre"],
    ["SIP ALG", "Fermé au dernier relevé du 14 décembre"],
    ["Streaming relay", "Aucun trouvé"],
    ["WPS", "En sécurisation, vérification en attente"],
  ]
    .map(([label, value]) => `<li><strong>${label}</strong> : ${value}</li>`)
    .join("");
  const wifiPins = AUDIT_PINS.filter((pin) => pin[0] === "wifi").map(auditPinCard).join("");
  const otherPins = AUDIT_PINS.filter((pin) => pin[0] === "autre").map(auditPinCard).join("");
  return new Response(
    auditPage(
      "Audit réseau maison",
      `<h1>Audit réseau maison</h1>
       <p><strong>Verdict au 16 décembre 2026 :</strong> aucune intrusion prouvée.
          Bb-chats reste l’appareil inconnu prioritaire, déconnecté et sous surveillance.
          Anthony ne reconnaît pas cet appareil.</p>
       <p>Historique disponible du 23 septembre au 16 décembre 2026 : 25 pins,
          13 Wi-Fi et 12 autres protocoles, 28 adresses matérielles historiques
          et 6 606 mentions dans les logs du 23 septembre au 29 novembre.
          Aucun GPS d’appareil n’est prouvé et aucune location exacte n’est
          sourcée : 0/25. Le champ Location exacte est donc « inconnue —
          non prouvée » pour chaque pin; les zones restantes sont approximatives,
          au niveau du secteur, de la ville ou du relais.</p>
       <h2>Carte des appareils, temps réel</h2>
       ${auditMapSvg()}
       <p id="live-status">Instantané du 16 décembre 2026. Actualisation automatique aux 30 secondes.</p>
       <script>
       async function refreshLive(){try{const r=await fetch('/audit/live.json',{credentials:'same-origin'});if(!r.ok)return;const d=await r.json();document.getElementById('live-status').textContent='Relevé '+d.releve+' · connectés : '+d.connectes.join(', ')+' · invités '+d.invites+' · inconnus déconnectés : '+d.inconnus_deconnectes.join(', ')+' · Bb-chats '+d.bb_chats.etat+' · GPS prouvé '+d.gps_prouve+' · vérifié à '+new Date().toLocaleTimeString('fr-CA');}catch(e){}}
       refreshLive();setInterval(refreshLive,30000);
       </script>
       ${auditDatesSection()}
       <h2>État du routeur</h2>
       <ul>${rows}</ul>
       <h2>Appareils et traces Wi-Fi</h2>
       <div class="grid">${wifiPins}</div>
       <h2>Autres protocoles et relais</h2>
       <div class="grid">${otherPins}</div>
       <h2>Limites et trous de preuve</h2>
       <ul>
         <li>Avant le 23 septembre 2026 : aucune donnée disponible.</li>
         <li>Après le 29 novembre : relevés ponctuels seulement, pas de couverture continue.</li>
         <li>Réinitialisation du modem le 4 décembre : continuité des journaux inconnue.</li>
         <li>Le routeur Bell ne conserve ni destinations historiques, ni dates exactes de connexion pour Bb-chats, R500-U, Galaxy ou iPhone.</li>
         <li>Le pourcentage Bell de Bb-chats est une part estimée de l’upload sur 30 jours, sans volume absolu ni destination.</li>
         <li>Les détails sensibles restent dans l’audit privé, jamais dans cette page.</li>
       </ul>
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
  if (path === "/audit/live.json" && request.method === "GET") {
    return new Response(JSON.stringify(AUDIT_LIVE_SNAPSHOT), {
      status: 200,
      headers: { ...AUDIT_HEADERS, "Content-Type": "application/json; charset=utf-8" },
    });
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
