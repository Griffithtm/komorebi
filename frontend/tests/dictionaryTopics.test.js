import test from 'node:test'
import assert from 'node:assert/strict'
import { assignToTopic, deleteTopic, removeTopicItem, dictionaryItemsPath, dictionaryTopicStatsPath } from '../src/features/dictionary/api/catalogApi.js'

test('topic requests preserve large ids and send bulk assignment or bodyless deletion', async (t) => {
  const id = '9007199254740993'
  const calls = []
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push({ url, ...options })
    return options.method === 'DELETE' ? new Response(null, { status: 204 }) : Response.json({ id })
  })
  await assignToTopic(id, ['7', '8'])
  assert.equal(await removeTopicItem(id, '7'), null)
  assert.equal(await deleteTopic(id), null)
  assert.deepEqual(JSON.parse(calls[0].body), { item_ids: ['7', '8'] })
  assert.equal(calls[0].url, '/api/v1/dictionary/manage/topics/' + id + '/items')
  assert.deepEqual(calls.slice(1).map(({ url, method, body }) => [url, method, body]), [
    ['/api/v1/dictionary/manage/topics/' + id + '/items/7', 'DELETE', undefined],
    ['/api/v1/dictionary/manage/topics/' + id, 'DELETE', undefined],
  ])
  for (const call of calls) assert.equal(call.headers.get('X-Komorebi-Request'), '1')
  assert.equal(dictionaryTopicStatsPath('N4'), '/api/v1/dictionary/manage/topics/stats?level=N4')
  const url = new URL(dictionaryItemsPath({ level: 'N4', without_topic: true, verified: false }), 'http://localhost')
  assert.equal(url.searchParams.get('without_topic'), 'true')
  assert.equal(url.searchParams.get('verified'), 'false')
})
