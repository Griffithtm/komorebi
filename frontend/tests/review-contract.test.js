import assert from 'node:assert/strict'
import test from 'node:test'
import { readStudyPage } from '../src/features/practice/api/studyApi.js'
import { reviewHref, mergeReviewItems } from '../src/features/practice/model/review.js'
import { resolveQuizSettings } from '../src/features/practice/model/quizSettings.js'
import { startQuiz } from '../src/features/practice/api/kanaQuizApi.js'

const item = { item_id: '9007199254740993', item_type: 'KANA', item_text: 'ツ', level_code: 'INTRO',
  mastery_level: 1, due_on: '2026-12-15', script: 'KATAKANA' }

test('FR-403: Kana due link retains target string ID and Katakana script through quiz settings', () => {
  const link = reviewHref((flow, screen) => '/learner/' + flow + '/' + screen, item)
  const settings = resolveQuizSettings(link.slice(link.indexOf('?')))
  assert.equal(settings.script, 'KATAKANA')
  assert.equal(settings.itemId, item.item_id)
  assert.equal(settings.kind, 'kana')
  for (const kind of ['KANJI', 'WORD', 'GRAMMAR']) {
    const query = new URL(reviewHref((f, s) => 'http://local/' + f + '/' + s,
      { ...item, item_type: kind, level_code: 'N4', script: null }), 'http://local').searchParams
    assert.equal(query.get('level'), 'N4')
    assert.equal(query.get(kind === 'GRAMMAR' ? 'item' : 'item_id'), item.item_id)
  }
})
test('FR-403: continuation encoded once; page 101+ remains reachable without duplicate IDs', async (t) => {
  const cursor = 'opaque-123'
  t.mock.method(globalThis, 'fetch', async (url) => {
    assert.equal(url, '/api/v1/study/review?cursor=' + cursor)
    return Response.json({ items: [item], next_cursor: null })
  })
  const page = await readStudyPage('review', undefined, cursor)
  const previous = Array.from({ length: 100 }, (_, i) => ({ ...item, item_id: String(i + 1) }))
  assert.equal(mergeReviewItems(previous, page.items).length, 101)
  assert.equal(mergeReviewItems([item], [item]).length, 1)
})
test('FR-403: malformed due pages fail explicitly, never become an empty review', async (t) => {
  let payload
  t.mock.method(globalThis, 'fetch', async () => Response.json(payload))
  for (payload of [null, {}, { items: [] }, { items: [], next_cursor: '' },
    ...[{ script: null }, { mastery_level: 6 }, { due_on: '2026-02-30' }, { item_id: 1 }]
      .map((patch) => ({ items: [{ ...item, ...patch }], next_cursor: null }))]) {
    await assert.rejects(readStudyPage('review'), /hàng ôn không hợp lệ/)
  }
})
test('approved targeted quiz passes item_id unchanged with mutation marker', async (t) => {
  const settings = { script: 'KATAKANA', mode: 'READ', count: 5, item_id: item.item_id }
  t.mock.method(globalThis, 'fetch', async (_, request) => {
    assert.deepEqual(JSON.parse(request.body), settings)
    assert.equal(request.headers.get('X-Komorebi-Request'), '1')
    return Response.json({ questions: [] })
  })
  await startQuiz('kana', settings)
})
