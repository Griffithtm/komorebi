import test from 'node:test'
import assert from 'node:assert/strict'
import { dictionaryItemsPath, dictionaryProgressPath } from '../src/features/dictionary/api/catalogApi.js'

test('dictionary learning filters combine without losing stroke boundaries or exact radical', () => {
  for (const stroke_count of [1, 30]) {
    const filters = { q: '木', kind: 'KANJI', level: 'N4', topic_id: '9007199254740993', radical: '木', stroke_count, mastery: 'MASTERED' }
    const url = new URL(dictionaryItemsPath(filters), 'http://localhost')
    for (const [name, value] of Object.entries(filters)) assert.equal(url.searchParams.get(name), String(value))
  }
})

test('due filter is sent only when enabled and progress uses its public contract', () => {
  const enabled = new URL(dictionaryItemsPath({ topic_id: '7', due: true }), 'http://localhost')
  assert.equal(enabled.searchParams.get('due'), 'true')
  const all = new URL(dictionaryItemsPath({ topic_id: '7' }), 'http://localhost')
  assert.equal(all.searchParams.has('due'), false)
  assert.equal(dictionaryProgressPath, '/api/v1/dictionary/progress')
})
