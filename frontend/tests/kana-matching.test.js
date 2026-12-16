import assert from 'node:assert/strict'
import { test } from 'node:test'
import { matchingPairs, shuffleKana } from '../src/features/practice/model/useKanaMatching.js'

test('matching round contains at most six unambiguous Kana–romaji pairs without changing the catalogue', () => {
  const items = Array.from({ length: 10 }, (_, index) => ({ id: String(index + 1), glyph: String.fromCodePoint(0x3042 + index), romaji: 'reading' + index }))
  const original = structuredClone(items)
  const pairs = matchingPairs(items)
  assert.equal(pairs.length, 6)
  assert.equal(new Set(pairs.map(({ id }) => id)).size, 6)
  assert.ok(pairs.every((item) => items.includes(item)))
  assert.deepEqual(items, original)
  assert.deepEqual(shuffleKana([]), [])
})

test('small or incomplete catalogues never produce duplicate readings or unsolvable pairs', () => {
  const pairs = matchingPairs([
    { id: '1', glyph: 'し', romaji: 'shi' }, { id: '2', glyph: 'し', romaji: 'si' },
    { id: '3', glyph: 'じ', romaji: 'ji' }, { id: '4', glyph: 'ぢ', romaji: 'ji' },
    { id: '5', glyph: '', romaji: 'empty' }, { id: '6', glyph: 'あ', romaji: null },
  ])
  assert.equal(pairs.length, 2)
  assert.equal(new Set(pairs.map(({ glyph }) => glyph)).size, 2)
  assert.equal(new Set(pairs.map(({ romaji }) => romaji)).size, 2)
  assert.deepEqual(matchingPairs([]), [])
})
