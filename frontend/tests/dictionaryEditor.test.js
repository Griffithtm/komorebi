import assert from 'node:assert/strict'
import test from 'node:test'
import { createDictionaryItem, verifyDictionaryItems, dictionaryItemsPath } from '../src/features/dictionary/api/catalogApi.js'

// BR-20: false là giá trị lọc hợp lệ, không được bị bỏ khi dựng URL.
test('lọc chưa kiểm và nguồn ví dụ giữ các bộ lọc cũ', () => {
  const url = new URL(dictionaryItemsPath({ q: '学校', kind: 'WORD', level: 'N4', topic_id: '7', verified: false, example_source: 'AI_ASSISTED' }), 'http://localhost')
  assert.equal(url.searchParams.get('verified'), 'false')
  assert.equal(url.searchParams.get('example_source'), 'AI_ASSISTED')
  assert.equal(url.searchParams.get('q'), '学校')
  assert.equal(url.searchParams.get('kind'), 'WORD')
  assert.equal(url.searchParams.get('level'), 'N4')
  assert.equal(url.searchParams.get('topic_id'), '7')
})

// BR-19, BR-20: payload tạo và xác nhận dùng đúng cột, giữ mã dạng chuỗi.
test('tạo mục và xác nhận nhiều mục gửi đúng hợp đồng quản lý', async (t) => {
  const calls = []
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push({ url, method: options.method, body: JSON.parse(options.body), csrf: options.headers.get('X-Komorebi-Request') })
    return Response.json(url.endsWith('/verify') ? { updated: 1 } : { item: { id: '9007199254740993' } })
  })
  const item = { kind: 'WORD', text: '学校', level: 'N5', reading: 'がっこう', meaning_vi: 'trường', topic_id: '7' }
  assert.equal((await createDictionaryItem(item)).item.id, '9007199254740993')
  assert.equal((await verifyDictionaryItems(['9007199254740993', '8'])).updated, 1)
  assert.deepEqual(calls, [
    { url: '/api/v1/dictionary/manage/items', method: 'POST', body: item, csrf: '1' },
    { url: '/api/v1/dictionary/manage/items/verify', method: 'POST', body: { item_ids: ['9007199254740993', '8'] }, csrf: '1' },
  ])
})
