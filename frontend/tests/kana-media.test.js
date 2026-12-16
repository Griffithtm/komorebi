import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import test from 'node:test'
import { words } from '../src/features/practice/model/library.js'

test('FR-405: every seeded N5/N4 vocabulary item has a nonempty bundled MP3', () => {
  assert.equal(words.length, 40)
  for (const { glyph, reading } of words) {
    assert.ok(reading, glyph)
    const code = Array.from(glyph, (letter) => letter.codePointAt(0).toString(16).padStart(5, '0')).join('-')
    const audio = readFileSync(new URL('../src/features/practice/assets/audio/word-' + code + '.mp3', import.meta.url))
    assert.ok(audio.length > 1000, glyph)
  }
})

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

test('pronunciation catalogue regression: every exported word has bundled MP3 without device TTS', () => {
  const catalogue = JSON.parse(readFileSync(new URL('./fixtures/pronunciation-audio.json', import.meta.url), 'utf8'))
  assert.ok(catalogue.some((word) => word.glyph === '人' && word.reading === 'ひと'))
  for (const { glyph, reading } of catalogue) {
    assert.ok(reading, glyph)
    const code = Array.from(glyph, (letter) => letter.codePointAt(0).toString(16).padStart(5, '0')).join('-')
    const mp3 = readFileSync(new URL('../src/features/practice/assets/audio/word-' + code + '.mp3', import.meta.url))
    assert.ok(mp3.length > 1000, glyph)
  }
})
