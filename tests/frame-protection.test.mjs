import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'

const rules = await readFile(new URL('../public/_headers', import.meta.url), 'utf8')
const source = await readFile(new URL('../worker/index.js', import.meta.url), 'utf8')
const { default: worker } = await import(`data:text/javascript,${encodeURIComponent(source)}`)

test('every static file refuses to be shown inside another site', () => {
  const lines = rules.split('\n').filter((line) => line && !line.startsWith('#'))
  // The first rule covers every path, and nothing below it takes a header away.
  assert.equal(lines[0], '/*')
  const headers = lines.slice(1, 3).map((line) => line.trim())
  assert.deepEqual(headers, ["Content-Security-Policy: frame-ancestors 'none'", 'X-Frame-Options: DENY'])
  assert.doesNotMatch(rules, /^\s*!/m)
})

test('the home page keeps the headers that the static file came with', async () => {
  const response = await worker.fetch(new Request('https://www.anthonypaquet.com/'), {
    CANONICAL_HOST: 'www.anthonypaquet.com',
    ASSETS: {
      fetch: () =>
        new Response('<html lang="en"></html>', {
          headers: { 'Content-Security-Policy': "frame-ancestors 'none'", 'X-Frame-Options': 'DENY' },
        }),
    },
  })
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('Content-Security-Policy'), "frame-ancestors 'none'")
  assert.equal(response.headers.get('X-Frame-Options'), 'DENY')
})
