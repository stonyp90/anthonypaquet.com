import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'

// Load the production Worker unchanged in Node without changing the module type
// of the project's CommonJS Next/PostCSS/Tailwind configuration files.
const source = await readFile(new URL('../worker/index.js', import.meta.url), 'utf8')
const { default: worker } = await import(`data:text/javascript,${encodeURIComponent(source)}`)

test('an alternate custom domain redirects to canonical HTTPS with its path and query', async () => {
  const request = new Request('http://anthonypaquet.com/fr/?source=portfolio')
  const response = await worker.fetch(request, {
    CANONICAL_HOST: 'www.anthonypaquet.com',
    ASSETS: { fetch: () => assert.fail('redirects must not fetch an asset') },
  })

  assert.equal(response.status, 301)
  assert.equal(response.headers.get('Location'), 'https://www.anthonypaquet.com/fr/?source=portfolio')
})

for (const [name, url, canonical] of [
  ['canonical domain', 'https://www.anthonypaquet.com/fr/', 'www.anthonypaquet.com'],
  ['Workers preview', 'https://portfolio-preview.workers.dev/fr/', 'www.anthonypaquet.com'],
  ['local environment without canonical configuration', 'http://localhost:3000/fr/', undefined],
]) {
  test(`${name} forwards the original request and the asset response`, async () => {
    const request = new Request(url)
    const assetResponse = new Response('<html lang="fr"></html>', { status: 200 })
    let receivedRequest
    const response = await worker.fetch(request, {
      CANONICAL_HOST: canonical,
      ASSETS: {
        fetch: (value) => {
          receivedRequest = value
          return assetResponse
        },
      },
    })

    assert.equal(receivedRequest, request)
    assert.equal(response, assetResponse)
  })
}

/* ---- Language: French browsers land on /fr/, explicit choices win ---------- */

const htmlAsset = (lang) => ({
  fetch: () => new Response(`<html lang="${lang}"></html>`, { status: 200, headers: { 'Content-Type': 'text/html' } }),
})
const visit = (url, headers = {}) =>
  worker.fetch(new Request(url, { headers }), { CANONICAL_HOST: 'www.anthonypaquet.com', ASSETS: htmlAsset('en') })

for (const header of ['fr-CA,fr;q=0.9,en-US;q=0.8,en;q=0.7', 'fr', 'es-ES,fr;q=0.8,en;q=0.5']) {
  test(`a French-first browser (${header}) opening the English home page goes to /fr/`, async () => {
    const response = await visit('https://www.anthonypaquet.com/', { 'Accept-Language': header })
    assert.equal(response.status, 302)
    assert.equal(response.headers.get('Location'), 'https://www.anthonypaquet.com/fr/')
    assert.match(response.headers.get('Vary'), /Accept-Language/)
    assert.match(response.headers.get('Cache-Control'), /no-store/)
  })
}

for (const header of ['en-US,en;q=0.9,fr;q=0.8', 'de-DE,de;q=0.9', '', undefined]) {
  test(`a browser that does not prefer French (${header ?? 'no header'}) gets English`, async () => {
    const response = await visit('https://www.anthonypaquet.com/', header === undefined ? {} : { 'Accept-Language': header })
    assert.equal(response.status, 200)
    assert.equal(await response.text(), '<html lang="en"></html>')
    assert.match(response.headers.get('Vary'), /Accept-Language/)
  })
}

test('the language picked with the switch beats a French browser', async () => {
  const response = await visit('https://www.anthonypaquet.com/', {
    'Accept-Language': 'fr-CA,fr;q=0.9',
    Cookie: 'theme=dark; lang=en',
  })
  assert.equal(response.status, 200)
  assert.equal(await response.text(), '<html lang="en"></html>')
})

test('a French choice sends an English browser from the home page to /fr/', async () => {
  const response = await visit('https://www.anthonypaquet.com/', { 'Accept-Language': 'en-US', Cookie: 'lang=fr' })
  assert.equal(response.status, 302)
  assert.equal(response.headers.get('Location'), 'https://www.anthonypaquet.com/fr/')
})

test('the French page is never redirected, whatever the browser says', async () => {
  const response = await visit('https://www.anthonypaquet.com/fr/', { 'Accept-Language': 'en-US,en;q=0.9' })
  assert.equal(response.status, 200)
})

for (const [from, lang, location] of [
  ['https://www.anthonypaquet.com/fr/?lang=en', 'en', 'https://www.anthonypaquet.com/'],
  ['https://www.anthonypaquet.com/?lang=fr&ref=card', 'fr', 'https://www.anthonypaquet.com/fr/?ref=card'],
]) {
  test(`?lang=${lang} remembers the choice and lands on a clean URL`, async () => {
    const response = await visit(from, { 'Accept-Language': lang === 'en' ? 'fr-CA' : 'en-US' })
    assert.equal(response.status, 302)
    assert.equal(response.headers.get('Location'), location)
    const cookie = response.headers.get('Set-Cookie')
    assert.match(cookie, new RegExp(`^lang=${lang};`))
    assert.match(cookie, /Path=\//)
    assert.match(cookie, /SameSite=Lax/)
    assert.match(cookie, /Secure/)
  })
}

test('assets and the CV are served untouched for a French browser', async () => {
  const pdf = new Response('%PDF-', { status: 200 })
  const request = new Request('https://www.anthonypaquet.com/AnthonyPaquet.pdf', { headers: { 'Accept-Language': 'fr-CA' } })
  const response = await worker.fetch(request, { CANONICAL_HOST: 'www.anthonypaquet.com', ASSETS: { fetch: () => pdf } })
  assert.equal(response, pdf)
})

/* ---- /audit : private page, server-side password auth -------------------- */

import { pbkdf2Sync, randomBytes } from 'node:crypto'

// Test-only fixture password, not a real credential.
const TEST_PASSWORD = 'test-only-audit-password-fixture'
const testSalt = randomBytes(16)
const testHash =
  `pbkdf2-sha256$100000$${testSalt.toString('base64')}$` +
  pbkdf2Sync(TEST_PASSWORD, testSalt, 100000, 32, 'sha256').toString('base64')
const auditEnv = (overrides = {}) => ({
  CANONICAL_HOST: 'www.anthonypaquet.com',
  ASSETS: { fetch: () => new Response('<html>asset</html>', { status: 200 }) },
  AUDIT_PASSWORD_HASH: testHash,
  AUDIT_SESSION_SECRET: 'test-only-session-secret-at-least-32-chars',
  AUDIT_LOGIN_LIMITER: { limit: async () => ({ success: true }) },
  ...overrides,
})
const auditRequest = (path, init = {}) =>
  new Request(`https://www.anthonypaquet.com${path}`, {
    ...init,
    headers: { 'CF-Connecting-IP': '203.0.113.7', ...(init.headers ?? {}) },
  })
const login = (password, env = auditEnv()) =>
  worker.fetch(
    auditRequest('/audit/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ password }).toString(),
    }),
    env,
  )

for (const path of ['/audit', '/audit/', '/audit/anything', '/audit/allergique-djcat-poster.jpg']) {
  test(`${path} answers 401 with a generic form and no audit detail when unauthenticated`, async () => {
    const response = await worker.fetch(auditRequest(path), auditEnv())
    assert.equal(response.status, 401)
    const body = await response.text()
    assert.match(body, /type="password"/)
    assert.doesNotMatch(body, /UPnP|DLNA|WPS|Streaming relay|Bb-chats|R500-U/i)
    assert.match(response.headers.get('Cache-Control'), /no-store/)
    assert.match(response.headers.get('X-Robots-Tag'), /noindex/)
  })
}

test('/audit stays closed (401) when the secrets are not configured', async () => {
  const env = auditEnv({ AUDIT_PASSWORD_HASH: undefined, AUDIT_SESSION_SECRET: undefined })
  assert.equal((await worker.fetch(auditRequest('/audit/'), env)).status, 401)
  assert.equal((await login(TEST_PASSWORD, env)).status, 401)
})

test('a wrong password is refused with 401 and no session cookie', async () => {
  const response = await login('wrong-test-password')
  assert.equal(response.status, 401)
  assert.equal(response.headers.get('Set-Cookie'), null)
})

test('the right password opens a signed HttpOnly session that serves the redacted page', async () => {
  const response = await login(TEST_PASSWORD)
  assert.equal(response.status, 303)
  const cookie = response.headers.get('Set-Cookie')
  assert.match(cookie, /^audit_session=v1\.\d+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+;/)
  assert.match(cookie, /HttpOnly/)
  assert.match(cookie, /Secure/)
  assert.match(cookie, /SameSite=Strict/)
  assert.doesNotMatch(cookie, new RegExp(TEST_PASSWORD))

  const session = cookie.split(';')[0]
  const page = await worker.fetch(auditRequest('/audit/', { headers: { Cookie: session } }), auditEnv())
  assert.equal(page.status, 200)
  const body = await page.text()
  assert.match(body, /Audit réseau maison/)
  assert.match(body, /25 pins/)
  assert.match(body, /Bb-chats/)
  assert.match(body, /R500-U/)
  assert.match(body, /Galaxy A23 5G UW/)
  assert.match(body, /Aucun GPS/)
  assert.match(body, /Anneaux = famille de protocole/)
  assert.match(body, /46\.83055, -71\.30556/)
  assert.match(body, /coordonnées inconnues|inconnues/)
  assert.match(body, /Dates prouvées/)
  assert.match(body, /Location exacte/)
  assert.match(body, /locations exactes|location exacte/i)
  assert.ok((body.match(/inconnue — non prouvée/gi) || []).length >= 25)
  assert.match(body, /IP statique configurée sur l’appareil/)
  assert.doesNotMatch(body, /\b\d{1,3}(?:\.\d{1,3}){3}\b|(?:[0-9a-f]{2}:){5}[0-9a-f]{2}|SSID/i)

  const tampered = await worker.fetch(
    auditRequest('/audit/', { headers: { Cookie: `${session}x` } }),
    auditEnv(),
  )
  assert.equal(tampered.status, 401)
})

test('login attempts are rate limited before the password is checked', async () => {
  const env = auditEnv({ AUDIT_LOGIN_LIMITER: { limit: async () => ({ success: false }) } })
  const response = await login(TEST_PASSWORD, env)
  assert.equal(response.status, 429)
  assert.equal(response.headers.get('Retry-After'), '60')
})

test('/__audit-visit stays removed (404)', async () => {
  const response = await worker.fetch(auditRequest('/__audit-visit'), {
    CANONICAL_HOST: 'www.anthonypaquet.com',
    ASSETS: {
      fetch: () => new Response('<html>not found</html>', { status: 200, headers: { 'Content-Type': 'text/html' } }),
    },
  })
  assert.equal(response.status, 404)
  assert.match(response.headers.get('Cache-Control'), /no-store/)
})
