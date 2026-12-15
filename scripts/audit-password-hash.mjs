// Generates the AUDIT_PASSWORD_HASH secret value for the private /audit page.
//
// The password is read from stdin only: never pass it as a command-line
// argument (visible in shell history and the process list), never type it in
// chat, and never log it. Only the PBKDF2 hash is printed.
//
// Recommended: use a long random password generated and kept in a password
// manager / Secure Vault, not a short dictated one. Example, value never
// shown on screen or in history:
//
//   read -s -p "Mot de passe audit: " PW; echo
//   printf '%s' "$PW" | node scripts/audit-password-hash.mjs \
//     | npx wrangler secret put AUDIT_PASSWORD_HASH
//   unset PW
//   openssl rand -base64 48 | npx wrangler secret put AUDIT_SESSION_SECRET
//
// Rotating AUDIT_SESSION_SECRET invalidates every existing session cookie.

import { pbkdf2Sync, randomBytes } from 'node:crypto'
import { readFileSync } from 'node:fs'

const password = readFileSync(0, 'utf8').replace(/\r?\n$/, '')
if (!password) {
  console.error('Empty password on stdin; nothing generated.')
  process.exit(1)
}
if (password.length < 16) {
  console.error(
    'Warning: password is shorter than 16 characters. A long random password kept in a vault is strongly recommended.',
  )
}

const iterations = 100000 // Workers PBKDF2 cap; worker/index.js requires this value.
const salt = randomBytes(16)
const hash = pbkdf2Sync(password, salt, iterations, 32, 'sha256')
process.stdout.write(`pbkdf2-sha256$${iterations}$${salt.toString('base64')}$${hash.toString('base64')}\n`)
