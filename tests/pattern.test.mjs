import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'

// The /pattern page is generic and educational. It must keep its exact public
// resources, its no-diagnosis and no-accusation limits, and carry no private
// detail, no personal name and no pointer to private records.
const PAGE = new URL('../app/(fr)/pattern/page.tsx', import.meta.url)

test('pattern page keeps the exact Québec resources as call links', async () => {
  const text = await readFile(PAGE, 'utf8')
  for (const expected of [
    "number: '911'",
    "href: 'tel:911'",
    "number: '988'",
    "href: 'tel:988'",
    "number: '811'",
    "href: 'tel:811'",
    'Option 2 au Québec',
    "number: '1 866 532-2822'",
    "href: 'tel:+18665322822'",
    'CAVAC',
  ]) {
    assert.ok(text.includes(expected), `missing resource ${expected}`)
  }
})

test('pattern page explains the cycle and the protection steps', async () => {
  const text = await readFile(PAGE, 'utf8')
  for (const expected of [
    'Pression et peur répétées',
    'Provocation',
    'Réaction isolée',
    'Renversement des rôles',
    'DARVO',
    'chronologie complète',
    'preuves originales',
    'témoins',
    'ordonnance de protection',
    'rien de grave n’arrive',
    'personne ne soit blessé',
  ]) {
    assert.ok(text.toLowerCase().includes(expected.toLowerCase()), `missing ${expected}`)
  }
})

test('pattern page states its limits and carries no private detail', async () => {
  const text = await readFile(PAGE, 'utf8')
  assert.match(text, /information générale/)
  assert.match(text, /aucun diagnostic/)
  assert.match(text, /aucune accusation/)
  assert.match(text, /pas un avis|ne remplace ni un avis/)
  // No private records, no email, no personal names in the shipped copy.
  assert.doesNotMatch(text, /registre|protection-preuves|[\w.+-]+@[\w-]+\.[\w.]+/)
  assert.doesNotMatch(text, /\bAnthony\b|\bPaquet\b/)
  // Visible copy follows the studio rule. No dash punctuation, no semicolons
  // outside the CSS block.
  const copy = text.replace(/const css = `[\s\S]*?`/, '')
  assert.doesNotMatch(copy, /[—–]/)
  const jsxText = copy.slice(copy.indexOf('export default'))
  assert.doesNotMatch(jsxText, /;/)
})
