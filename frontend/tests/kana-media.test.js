import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import test from 'node:test'

test('FR-201/401: all 208 seeded Kana have audio; 142 study Kana have stroke references', () => {
  const seed = readFileSync(new URL('../../db/migration/V002__seed_kana.sql', import.meta.url), 'utf8')
  const glyphs = [...seed.matchAll(/\('KANA', '([^']+)'/g)].map((entry) => entry[1])
  assert.equal(glyphs.length, 208)
  for (const glyph of glyphs) {
    const code = Array.from(glyph, (letter) => letter.codePointAt(0).toString(16).padStart(5, '0')).join('-')
    assert.ok(existsSync(new URL('../src/features/practice/assets/audio/kana-' + code + '.mp3', import.meta.url)), glyph)
  }
  const references = [...seed.matchAll(/'kanjivg\/([0-9a-f]{5}\.svg)'/g)]
  assert.equal(references.length, 142)
  for (const [, file] of references)
    assert.ok(existsSync(new URL('../src/features/practice/assets/strokes/' + file, import.meta.url)), file)
})
