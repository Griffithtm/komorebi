import assert from 'node:assert/strict'
import test from 'node:test'
import { submitDictionaryReport } from '../src/features/dictionary/api/catalogApi.js'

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
