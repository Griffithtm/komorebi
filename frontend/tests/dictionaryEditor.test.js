import assert from 'node:assert/strict'
import test from 'node:test'
import { createDictionaryItem, verifyDictionaryItems, dictionaryItemsPath, dictionaryChangesPath, revertDictionaryChange } from '../src/features/dictionary/api/catalogApi.js'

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

// BR-20: lọc và hoàn tác phải giữ mã dạng chuỗi, không gửi giá trị cũ do trình duyệt tự dựng.
test('lịch sử lọc đúng URL và hoàn tác đúng dòng bằng POST', async (t) => {
  assert.equal(dictionaryChangesPath(null), null)
  assert.equal(dictionaryChangesPath('7'), '/api/v1/dictionary/manage/items/7/changes')
  const url = new URL(dictionaryChangesPath('7', { source: 'MANUAL', field: 'MEANING_VI' }), 'http://localhost')
  assert.equal(url.searchParams.get('source'), 'MANUAL')
  assert.equal(url.searchParams.get('field'), 'MEANING_VI')
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, '/api/v1/dictionary/manage/items/7/changes/9007199254740993/revert')
    assert.equal(options.method, 'POST')
    assert.equal(options.body, undefined)
    assert.equal(options.headers.get('X-Komorebi-Request'), '1')
    return Response.json({ item: { id: '7' } })
  })
  assert.equal((await revertDictionaryChange('7', '9007199254740993')).item.id, '7')
})
