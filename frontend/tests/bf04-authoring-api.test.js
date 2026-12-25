import assert from 'node:assert/strict'
import test from 'node:test'
import { createExamDraft, createQuestionTopic, listQuestionTopics, listQuestions, publishExam, renameQuestionTopic, updateQuestion } from '../src/features/exams/api/authoringApi.js'
import { changeQuestionModeration, getQuestionModerationDetail } from '../src/features/exams/api/moderationApi.js'

test('lọc câu hỏi theo schema OpenAPI và giữ ID dạng chuỗi', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, '/api/v1/content/questions?level=N4&section=LISTENING&question_group_id=9007199254740993&include_hidden=true')
    assert.equal(options.method, undefined)
    return Response.json({ items: [] })
  })

  assert.deepEqual(await listQuestions({
    level: 'N4', section: 'LISTENING', questionGroupId: '9007199254740993', includeHidden: true,
  }), [])
})

test('gửi cập nhật câu hỏi bằng PUT với request-origin và body nguyên dạng', async (t) => {
  const body = {
    level: 'N5', section: 'VOCABULARY', type: 'SINGLE_CHOICE', prompt: '学校の読み方は？',
    question_group_id: null, sort_order: null, audio_key: null, image_key: null,
    explanation: null, source: 'SELF', source_note: null,
    options: [
      { content: 'がっこう', is_correct: true }, { content: 'こうこう', is_correct: false },
      { content: 'せんせい', is_correct: false }, { content: 'がくせい', is_correct: false },
    ],
  }
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, '/api/v1/content/questions/17')
    assert.equal(options.method, 'PUT')
    assert.equal(options.headers.get('X-Komorebi-Request'), '1')
    assert.deepEqual(JSON.parse(options.body), body)
    return Response.json({ id: '17', ...body, taken_down: false, locked: false, cloned_from_id: null })
  })

  await updateQuestion({ id: '17', body })
})

test('tạo và đăng đề dùng đúng route, verb, payload và header nguồn', async (t) => {
  const body = {
    title: 'N5 rút gọn', level: 'N5', exam_type: 'SHORT',
    sections: [
      { code: 'VOCABULARY', minutes: 8, items: [{ kind: 'QUESTION', question_id: '1' }] },
      { code: 'GRAMMAR_READING', minutes: 12, items: [] },
      { code: 'LISTENING', minutes: 10, items: [] },
    ],
  }
  const calls = []
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push({ url, options })
    return Response.json({ id: '37' })
  })

  await createExamDraft(body)
  await publishExam('37')

  assert.equal(calls[0].url, '/api/v1/content/exams')
  assert.equal(calls[0].options.method, 'POST')
  assert.equal(calls[0].options.headers.get('X-Komorebi-Request'), '1')
  assert.deepEqual(JSON.parse(calls[0].options.body), body)
  assert.equal(calls[1].url, '/api/v1/content/exams/37/publish')
  assert.equal(calls[1].options.method, 'POST')
  assert.equal(calls[1].options.headers.get('X-Komorebi-Request'), '1')
})

test('hậu kiểm nhóm dùng đúng endpoint, lý do và trạng thái idempotent từ API', async (t) => {
  const calls = []
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push({ url, options })
    return Response.json({ hidden: true, affected_exams: [] })
  })

  await getQuestionModerationDetail({ target: { kind: 'QUESTION_GROUP', id: '42' } })
  await changeQuestionModeration({ target: { kind: 'QUESTION_GROUP', id: '42' }, action: 'hide', reason: 'Nguồn sai.' })

  assert.equal(calls[0].url, '/api/v1/content-moderation/question-groups/42')
  assert.equal(calls[1].url, '/api/v1/content-moderation/question-groups/42/hide')
  assert.equal(calls[1].options.method, 'POST')
  assert.equal(calls[1].options.headers.get('X-Komorebi-Request'), '1')
  assert.deepEqual(JSON.parse(calls[1].options.body), { reason: 'Nguồn sai.' })
})

test('chủ đề câu hỏi dùng đúng API và lọc theo mã chủ đề', async (t) => {
  const calls = []
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push({ url, options })
    return Response.json({ items: [], id: '12' })
  })
  await listQuestionTopics({ level: 'N5' })
  await createQuestionTopic({ level: 'N5', topic_name: 'Gia đình' })
  await renameQuestionTopic({ id: '12', body: { topic_name: 'Gia đình mới' } })
  await listQuestions({ questionTopicId: '12' })
  assert.equal(calls[0].url, '/api/v1/content/question-topics?level=N5')
  assert.equal(calls[1].options.method, 'POST')
  assert.equal(calls[1].options.headers.get('X-Komorebi-Request'), '1')
  assert.deepEqual(JSON.parse(calls[1].options.body), { level: 'N5', topic_name: 'Gia đình' })
  assert.equal(calls[2].url, '/api/v1/content/question-topics/12')
  assert.equal(calls[2].options.method, 'PUT')
  assert.equal(calls[3].url, '/api/v1/content/questions?question_topic_id=12')
})