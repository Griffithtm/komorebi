import assert from 'node:assert/strict'
import test from 'node:test'
import {
  getGrammarExercises,
  getPublishedGrammar,
  listPublishedGrammar,
  submitGrammarExercises,
} from '../src/features/practice/api/publishedGrammarApi.js'

const point = { id: '42', point_code: 'N4-03', title: 'Bài ngữ pháp', level: 'N4', lesson_no: 3, reviewed: false }
const detail = { ...point, version_no: 2, structure: 'は', explanation: 'Giải thích', source: 'SELF',
  source_note: null, examples: [] }
const attempt = {
  client_attempt_id: '00000000-0000-0000-0000-000000000042',
  version_no: 2,
  answers: [{ question_id: '7', option_no: 3 }],
}
const saved = { attempt_id: '123', passed: true, mastery_level: 1, xp_awarded: 5, due_on: '2026-12-16',
  corrections: [{ question_id: '7', correct_option_no: 3, explanation: null }] }

test('G01: grammar list keeps level/status query contract', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, '/api/v1/grammar?level=N4&status=DUE')
    assert.equal(options.method, undefined)
    return Response.json({ items: [point] })
  })
  assert.deepEqual(await listPublishedGrammar({ level: 'N4', status: 'DUE' }), [point])
})

test('FR-503: malformed catalogue entries and examples become retryable errors, never a render crash', async (t) => {
  let payload
  t.mock.method(globalThis, 'fetch', async () => Response.json(payload))
  payload = detail
  assert.deepEqual(await getPublishedGrammar({ id: '42' }), detail)
  for (const invalid of [null, { ...point, id: 42 }, { ...point, title: null },
    { ...point, reviewed: 'false' }, { ...point, lesson_no: 0 }, { ...point, level: 'N3' }]) {
    payload = { items: [point, invalid] }
    await assert.rejects(listPublishedGrammar({ level: 'N4' }), /danh sách ngữ pháp không hợp lệ/)
  }
  for (const patch of [{ version_no: 0 }, { structure: null }, { source_note: undefined },
    { examples: [null] }, { examples: [{ id: '1', sentence_ja: '日本', meaning_vi: null, source: 'SELF' }] }]) {
    payload = { ...detail, ...patch }
    await assert.rejects(getPublishedGrammar({ id: '42' }), /điểm ngữ pháp không hợp lệ/)
  }
  payload = { ...detail, examples: [{ id: '1', sentence_ja: '{日本|にほん}', meaning_vi: null,
    source: 'TATOEBA', source_ref: null }] }
  assert.deepEqual(await getPublishedGrammar({ id: '42' }), payload)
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
    return Response.json(saved)
  })
  assert.deepEqual(await submitGrammarExercises({ id: '42', attempt }),
    saved)
})

test('FR-503: malformed choices or result cannot render a false saved success', async (t) => {
  let payload
  t.mock.method(globalThis, 'fetch', async () => Response.json(payload))
  for (payload of [{ version_no: 0, questions: [] }, { version_no: 1, questions: [{ id: '1', options: null }] }])
    await assert.rejects(getGrammarExercises({ id: '42' }), /bài tập ngữ pháp không hợp lệ/)
  for (const patch of [{ passed: 'true' }, { xp_awarded: 10 }, { due_on: '2026-02-30' },
    { corrections: [] }, { corrections: [{ question_id: '8', correct_option_no: 1, explanation: null }] }]) {
    payload = { ...saved, ...patch }
    await assert.rejects(submitGrammarExercises({ id: '42', attempt }), /kết quả ngữ pháp không hợp lệ/)
  }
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
