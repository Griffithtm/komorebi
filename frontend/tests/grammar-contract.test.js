import assert from 'node:assert/strict'
import test from 'node:test'
import {
  getGrammarExercises,
  getPublishedGrammar,
  listPublishedGrammar,
  submitGrammarExercises,
} from '../src/features/practice/api/publishedGrammarApi.js'

const detail = { id: '42', level: 'N4', lesson_no: 3, examples: [] }
const attempt = {
  client_attempt_id: '00000000-0000-0000-0000-000000000042',
  version_no: 2,
  answers: [{ question_id: '7', option_no: 3 }],
}

test('G01: grammar list keeps level/status query contract', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, '/api/v1/grammar?level=N4&status=DUE')
    assert.equal(options.method, undefined)
    return Response.json({ items: [detail] })
  })
  assert.deepEqual(await listPublishedGrammar({ level: 'N4', status: 'DUE' }), [detail])
})

test('G02: grammar detail rejects a mismatched response ID', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({ ...detail, id: '41' }))
  await assert.rejects(getPublishedGrammar({ id: '42' }), { message: 'Máy chủ trả điểm ngữ pháp không hợp lệ.' })
})

test('G03: exercises preserve version and reject malformed roots', async (t) => {
  let payload = { version_no: 2, questions: [] }
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, '/api/v1/grammar/42/exercises')
    assert.equal(options.signal, undefined)
    return Response.json(payload)
  })
  assert.deepEqual(await getGrammarExercises({ id: '42' }), payload)
  payload = { version_no: '2', questions: [] }
  await assert.rejects(getGrammarExercises({ id: '42' }), { message: 'Máy chủ trả bài tập ngữ pháp không hợp lệ.' })
})

test('G04: submit sends snake_case attempt and mutation marker', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, '/api/v1/grammar/42/exercises/submit')
    assert.equal(options.method, 'POST')
    assert.equal(options.headers.get('X-Komorebi-Request'), '1')
    assert.equal(options.headers.get('Content-Type'), 'application/json')
    assert.deepEqual(JSON.parse(options.body), attempt)
    return Response.json({ passed: true, mastery_level: 1, xp_awarded: 5 })
  })
  assert.deepEqual(await submitGrammarExercises({ id: '42', attempt }),
    { passed: true, mastery_level: 1, xp_awarded: 5 })
})

test('G05: adapter preserves error envelope and cancellation', async (t) => {
  let respond
  t.mock.method(globalThis, 'fetch', async (_url, options) => {
    if (options.signal?.aborted) throw options.signal.reason
    return respond()
  })
  const body = { error_code: 'GRAMMAR_VERSION_CHANGED', message: 'Phiên bản đã thay đổi.', request_id: 'grammar-test' }
  respond = () => Response.json(body, { status: 409 })
  await assert.rejects(submitGrammarExercises({ id: '42', attempt }), { ...body, status: 409 })
  const reason = new DOMException('Cancelled', 'AbortError')
  const signal = AbortSignal.abort(reason)
  await assert.rejects(getGrammarExercises({ id: '42', signal }), (error) => error === reason)
})
