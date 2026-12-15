import assert from 'node:assert/strict'
import test from 'node:test'
import { relatedReportFilters } from '../src/features/dictionary/model/catalog.js'
import { submitDictionaryReport, myDictionaryReportsPath, editMyDictionaryReport, withdrawMyDictionaryReport, dictionaryReviewListPath } from '../src/features/dictionary/api/catalogApi.js'

// Gửi sai tên trường thì backend gắn báo lỗi vào nội dung khác có cùng mã, nên mỗi loại phải ra đúng một trường.
test('báo lỗi gửi mã nội dung dưới đúng tên trường theo loại', async (t) => {
  const bodies = []
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, '/api/v1/dictionary/reports')
    bodies.push(JSON.parse(options.body))
    return Response.json({}, { status: 201 })
  })

  for (const kind of ['question', 'exam', 'kanji', 'word', 'grammar']) await submitDictionaryReport(kind, '209', 'Sai')

  assert.deepEqual(bodies, [
    { question_id: '209', description: 'Sai' },
    { exam_id: '209', description: 'Sai' },
    { item_id: '209', description: 'Sai' },
    { item_id: '209', description: 'Sai' },
    { item_id: '209', description: 'Sai' },
  ])
})

test('own report edits and withdrawals preserve ids, csrf and request bodies', async (t) => {
  const calls = []
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push({ url, ...options })
    return options.method === 'DELETE' ? new Response(null, { status: 204 }) : Response.json({ id: '9007199254740993' })
  })
  assert.equal(myDictionaryReportsPath(), '/api/v1/dictionary/reports')
  assert.equal(myDictionaryReportsPath('OPEN'), '/api/v1/dictionary/reports?status=OPEN')
  await editMyDictionaryReport('9007199254740993', 'mô tả')
  assert.equal(await withdrawMyDictionaryReport('9007199254740993'), null)
  assert.equal(calls[0].url, '/api/v1/dictionary/reports/9007199254740993')
  assert.equal(calls[0].method, 'PATCH')
  assert.deepEqual(JSON.parse(calls[0].body), { description: 'mô tả' })
  assert.equal(calls[1].method, 'DELETE')
  assert.equal(calls[1].body, undefined)
  for (const call of calls) assert.equal(call.headers.get('X-Komorebi-Request'), '1')
})

test('review links use exactly one target field by kind and preserve ALL and string ids', () => {
  for (const [item_kind, field] of [['KANJI', 'item_id'], ['WORD', 'item_id'], ['GRAMMAR', 'item_id'], ['QUESTION', 'question_id'], ['EXAM', 'exam_id']]) {
    const filters = relatedReportFilters({ item_kind, item_id: '9007199254740993' })
    assert.deepEqual(filters, { status: 'ALL', [field]: '9007199254740993' })
    const url = new URL(dictionaryReviewListPath({ ...filters, kind: item_kind }), 'http://localhost')
    assert.equal(url.searchParams.get(field), '9007199254740993')
    assert.equal(url.searchParams.get('status'), 'ALL')
    assert.equal(url.searchParams.get('kind'), item_kind)
    assert.equal(['item_id', 'question_id', 'exam_id'].filter((key) => url.searchParams.has(key)).length, 1)
  }
  assert.equal(dictionaryReviewListPath(), '/api/v1/dictionary/reports/review')
})
