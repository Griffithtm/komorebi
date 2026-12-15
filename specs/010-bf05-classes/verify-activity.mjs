import assert from 'node:assert/strict'
import { randomBytes, randomUUID } from 'node:crypto'

// Only for a seeded local QA database. The run adds isolated accounts and archives its own class.
const port = process.env.BF05_QA_PORT
assert.match(port ?? '', /^\d{4,5}$/)
const api = 'http://127.0.0.1:' + port + '/api/v1'
assert.ok(process.env.BF05_QA_ADMIN && process.env.BF05_QA_PASSWORD && process.env.BF05_QA_TEACHER)
const run = randomBytes(6).toString('hex')
const password = 'Qa-' + randomBytes(10).toString('hex') + 'A9'

async function call(path, cookie, method = 'GET', body, expected = 200) {
  const headers = { 'Content-Type': 'application/json', 'X-Komorebi-Request': '1' }
  if (cookie) headers.Cookie = cookie
  const response = await fetch(api + path, { headers, method, body: JSON.stringify(body), redirect: 'error' })
  const result = response.status === 204 ? {} : await response.json()
  assert.equal(response.status, expected, method + ' ' + path + ' ' + response.status + ' ' + (result.error_code ?? ''))
  if (path === '/auth/login') return response.headers.getSetCookie().find((v) => v.startsWith('komorebi_session=')).split(';')[0]
  return result
}
const login = (email, password) => call('/auth/login', null, 'POST', { email, password })
async function register(name) {
  const email = run + '-' + name + '@example.invalid'
  await call('/auth/register', null, 'POST', { full_name: 'QA ' + name, email, password }, 201)
  const cookie = await login(email, password)
  await call('/account/me', cookie, 'PATCH', { current_level: 'N5' })
  return cookie
}
const admin = await login(process.env.BF05_QA_ADMIN, process.env.BF05_QA_PASSWORD)
const other = await login(process.env.BF05_QA_TEACHER, process.env.BF05_QA_PASSWORD)
const teacher = await register('Teacher')
const lan = await register('Lan')
const minh = await register('Minh')
const flags = { is_experience_public: true, is_certificate_public: true, is_contact_public: false }
const app = await call('/classes/teacher-applications', teacher, 'POST', {
  specialty: 'N5', experience: 'Hai năm', region: 'Hà Nội', certificate: 'N2',
  contact_channel: 'qa@example.invalid', ...flags,
}, 201)
await call('/admin/teacher-applications/' + app.id, admin, 'PATCH', { status: 'APPROVED' })
const room = await call('/classes', teacher, 'POST', { name: 'QA ' + run }, 201)
for (const cookie of [lan, minh]) await call('/classes/join', cookie, 'POST', { consent: true, join_code: room.join_code })
const grammar = (await call('/grammar?level=N5', lan)).items.find((item) => item.point_code === 'BF04-PUBLISHED')
assert.ok(grammar, 'Cần dữ liệu kiểm thử ngữ pháp BF04-PUBLISHED')
const roomPath = '/classes/' + room.id
const tasks = roomPath + '/assignments'
const due = (hours) => new Date(Date.now() + hours * 3600000).toISOString()
const homework = await call(tasks, teacher, 'POST', {
  title: 'Từ và câu', type: 'GRAMMAR_SET', item_ids: [grammar.id], due_at: due(3),
}, 201)
const exam = await call(tasks, teacher, 'POST', {
  title: 'Đề lớp', type: 'GENERATED_EXAM', due_at: due(30),
  generated_exam: { level: 'N4', vocabulary_count: 5, grammar_reading_count: 5, listening_count: 5 },
}, 201)
const book = tasks + '/' + homework.id + '/gradebook'
const roster = (await call(book, teacher)).items
const learnerId = roster.find((s) => s.learner_name === 'QA Lan').learner_id
const otherId = roster.find((s) => s.learner_name === 'QA Minh').learner_id
const exercises = await call('/grammar/' + grammar.id + '/exercises', lan)
const result = await call('/grammar/' + grammar.id + '/exercises/submit', lan, 'POST', {
  client_attempt_id: randomUUID(), version_no: exercises.version_no,
  answers: exercises.questions.map((q, i) => ({ question_id: q.id, option_no: i + 1 })),
})
assert.equal(result.passed, true)
let attempt = await call('/exam-attempts', lan, 'POST', { exam_id: exam.exam_id, mode: 'MOCK' })
for (const section of ['VOCABULARY', 'GRAMMAR_READING', 'LISTENING']) {
  const path = '/exam-attempts/' + attempt.attempt.id
  for (const question of attempt.questions) await call(path + '/answers/' + question.id, lan, 'PUT', { option_no: 1 })
  attempt = await call(path + '/submit', lan, 'POST', { section })
}
const ops = {
  28: ['GET', `/classes/teacher-applications/history`, teacher],
  29: ['GET', `/classes/teacher-applications/history/${app.id}`, teacher],
  30: ['GET', `/classes/teaching/public-profile`, teacher],
  31: ['PATCH', `/classes/teaching/visibility`, teacher],
  32: ['GET', `/admin/teachers/${app.id}/impact`, admin],
  33: ['GET', `/classes/${room.id}/archive-impact`, teacher],
  34: ['GET', `/classes/${room.id}/members/${learnerId}/results`, teacher],
  35: ['GET', `/classes/my/${room.id}/summary`, lan],
  36: ['GET', `/classes/teaching/comparison`, teacher],
  37: ['GET', `/classes/${room.id}/reports/assignments`, teacher],
  38: ['GET', `/classes/${room.id}/reports/follow-up`, teacher],
  39: ['GET', `/classes/${room.id}/reports/weeks`, teacher],
  40: ['GET', `/classes/${room.id}/reports/exams`, teacher],
  41: ['GET', `/classes/${room.id}/reports/feedback`, teacher],
  42: ['GET', `/classes/${room.id}/reports/unavailable-content`, teacher],
  43: ['GET', `/classes/${room.id}/assignments/${homework.id}/reminders`, teacher],
  44: ['POST', `/classes/${room.id}/assignments/${homework.id}/reminders`, teacher],
  45: ['PATCH', `/classes/${room.id}/assignments/${homework.id}/feedback`, teacher],
  46: ['PATCH', `/classes/${room.id}/deadlines`, teacher],
  47: ['GET', `/classes/my-assignments/calendar`, minh],
  48: ['GET', `/classes/my-assignments/feedback`, lan],
  49: ['GET', `/classes/my-assignments/exam-results`, lan],
  50: ['GET', `/classes/my-assignments/${homework.id}/grammar`, lan],
  51: ['GET', `/classes/my-assignments/${homework.id}/receipt`, lan],
  52: ['GET', `/classes/${room.id}/reports/members`, teacher],
}

const read = async (id, cookie = ops[id][2]) => (await call(ops[id][1], cookie)).items
const write = (id, data, status = 200, cookie = teacher) => call(ops[id][1], cookie, ops[id][0], data, status)
for (const [id, [method, path, cookie]] of Object.entries(ops)) {
  const input = method === 'PATCH' ? {} : undefined
  await call(path, null, method, input, 401)
  await call(path, cookie === admin ? lan : admin, method, input, 403)
  if (method === 'GET') {
    const items = await read(id)
    assert.ok(Array.isArray(items))
    if (![38, 41, 42, 48].includes(+id)) assert.ok(items.length, 'Thiếu dữ liệu T' + id)
    if ([29,33,34,35,37,38,39,40,41,42,43,50,51,52].includes(+id)) assert.deepEqual(await read(id, other), [])
  }
}
assert.equal((await read(30))[0].contact_channel, null)
await write(31, { ...flags, is_contact_public: true })
assert.equal((await read(30))[0].contact_channel, 'qa@example.invalid')
await write(31, flags)
assert.equal((await read(32))[0].unfinished, 2)
assert.equal((await read(35))[0].submitted, 2)
assert.equal((await read(40))[0].attempts, 1)
assert.equal((await read(49))[0].total, attempt.result.total_score)
assert.equal((await read(50))[0].passed, true)
assert.equal((await read(50, minh))[0].passed, false)
assert.equal((await read(43))[0].learner_name, 'QA Minh')
await write(44, undefined, 404, other)
const sent = await Promise.all([write(44), write(44)])
assert.equal(sent[0].affected + sent[1].affected, 1)
assert.equal((await read(43))[0].reminded, true)
const reminders = (await call('/notifications', minh)).items.filter((n) => n.event_type === 'ASSIGNMENT_DUE_SOON')
assert.equal(reminders.length, 1)
assert.equal((await call('/notifications', lan)).items.some((n) => n.event_type === 'ASSIGNMENT_DUE_SOON'), false)
const group = { learner_ids: [learnerId], comment: 'Tiếp tục cố gắng' }
await write(45, group, 404, other)
await write(45, { ...group, learner_ids: [learnerId, otherId] }, 409)
assert.equal((await read(48)).length, 0)
await write(45, group)
await write(45, { ...group, comment: 'Ghi đè' }, 409)
assert.equal((await read(41))[0].comment, group.comment)
assert.equal((await read(48))[0].comment, group.comment)
assert.equal((await read(51))[0].comment, group.comment)
assert.deepEqual(await read(48, minh), [])
const extension = { assignment_ids: [homework.id, exam.id], due_at: due(48) }
await write(46, extension, 404, other)
await write(46, { ...extension, assignment_ids: [homework.id, homework.id] }, 400)
await write(46, { ...extension, due_at: due(4) }, 409)
assert.equal(Date.parse((await read(51))[0].due_at), Date.parse(homework.due_at))
assert.equal((await write(46, extension)).affected, 2)
assert.equal(Date.parse((await read(51))[0].due_at), Date.parse(extension.due_at))
await write(44, undefined, 409)
await call(tasks + '/' + exam.id + '/close', teacher, 'POST')
await write(46, { ...extension, due_at: due(80) }, 409)
assert.equal(Date.parse((await read(51))[0].due_at), Date.parse(extension.due_at))
assert.equal((await read(38))[0].missed, 1)
await call(roomPath + '/membership', lan, 'DELETE', undefined, 204)
for (const id of [35,47,48,49,50,51]) assert.deepEqual(await read(id, lan), [])
assert.equal((await read(47, minh))[0].unfinished, 1)
assert.equal((await read(34)).length, 2)
await call(roomPath + '/archive', teacher, 'POST')
assert.equal((await read(52)).length, 1)
console.info('PASS BF-05 T28–T52 · 25 operations, roles, ownership, feedback, reminders, rollback, membership')
