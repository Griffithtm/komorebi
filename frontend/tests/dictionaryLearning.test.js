import test from 'node:test'
import assert from 'node:assert/strict'
import { dictionaryItemsPath } from '../src/features/dictionary/api/catalogApi.js'

test('dictionary learning filters combine without losing stroke boundaries or exact radical', () => {
  for (const stroke_count of [1, 30]) {
    const filters = { q: '木', kind: 'KANJI', level: 'N4', topic_id: '9007199254740993', radical: '木', stroke_count, mastery: 'MASTERED' }
    const url = new URL(dictionaryItemsPath(filters), 'http://localhost')
    for (const [name, value] of Object.entries(filters)) assert.equal(url.searchParams.get(name), String(value))
  }
})
