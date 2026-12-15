import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'

// Local audit: create dedicated accounts, leave existing learners and content unchanged.
const base = 'http://localhost:5182/api/v1'
const psql = 'C:/Program Files/PostgreSQL/16/bin/psql.exe'
function raw(statement) {
  const result = spawnSync(psql, ['-X', '-q', '-h', 'localhost', '-p', '5432', '-U', 'jlpt_app', '-d', 'komorebi', '-v', 'ON_ERROR_STOP=1', '-Atc', statement], { encoding: 'utf8' })
  if (result.status !== 0) throw new Error(result.stderr || 'psql failed')
  return result.stdout.trim()
}
const rows = (statement) => JSON.parse(raw(`SELECT coalesce(json_agg(row_to_json(t)),'[]'::json) FROM (${statement}) t`))
const q = (value) => "'" + String(value).replaceAll("'", "''") + "'"
const results = []
async function check(name, action) {
  try { const details = await action(); results.push({ name, status: 'PASS', details }) }
  catch (error) { results.push({ name, status: 'FAIL', error: error.message }) }
}
function client() {
  let cookie = ''
  return async (path, body, method = body === undefined ? 'GET' : 'POST') => {
    const response = await fetch(base + path, { method, headers: { Cookie: cookie, 'Content-Type': 'application/json', 'X-Komorebi-Request': '1' },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }) })
    for (const entry of response.headers.getSetCookie()) if (entry.startsWith('komorebi_session=')) cookie = entry.split(';')[0]
    const text = await response.text()
    return { status: response.status, body: text ? JSON.parse(text) : null }
  }
}
const request = client(), other = client(), guest = client()
const suffix = randomUUID().slice(0, 8), password = 'Aa1!' + randomUUID()
const emails = ['a', 'b'].map((letter) => `bf02-e2e-${letter}-${suffix}@example.test`)
for (const [index, api] of [request, other].entries()) {
  assert.equal((await api('/auth/register', { email: emails[index], password, full_name: 'BF02 E2E AUDIT ' + index })).status, 201)
  assert.equal((await api('/auth/login', { email: emails[index], password })).status, 200)
}
const accounts = emails.map((email) => rows(`SELECT user_id::text id,email FROM user_account WHERE email=${q(email)}`)[0])
const learner = accounts[0].id, learnerB = accounts[1].id
const kana = rows("SELECT item_id::text id,item_text glyph,romaji,script,kana_group FROM study_item WHERE item_type='KANA'")
const vocabulary = rows("SELECT s.item_id::text id,s.item_type kind,s.item_text glyph,s.reading,s.level_code level,(SELECT meaning_vi FROM item_meaning m WHERE m.item_id=s.item_id ORDER BY sort_order LIMIT 1) meaning FROM study_item s WHERE item_type IN ('KANJI','WORD')")
const grammar = rows("SELECT s.item_id::text id,g.version_no FROM study_item s JOIN grammar_version g USING(item_id) WHERE s.item_type='GRAMMAR' AND g.status='PUBLISHED' ORDER BY s.item_id")
const count = () => rows(`SELECT count(*)::int n FROM practice_attempt WHERE learner_id=${learner}`)[0].n
const mastery = async (id, api = request) => (await api(`/study/items/${id}/mastery`)).body
const progress = async (api = request) => (await api('/study/progress')).body
const today = rows('SELECT public.vn_date(now())::text AS current_day')[0].current_day

await check('FR201 catalogue: both scripts/all groups; 208 glyphs; 142 references', async () => {
  let total = 0, references = 0
  for (const script of ['HIRAGANA', 'KATAKANA']) for (const group of ['BASIC', 'VOICED', 'COMBO']) {
    const response = await guest(`/kana?script=${script}&group=${group}`)
    assert.equal(response.status, 200); total += response.body.items.length
    for (const item of response.body.items) {
      assert.equal(item.script, script)
      if (group !== 'COMBO') {
        const reference = await guest('/study/writing-reference?item_id=' + item.id)
        assert.equal(reference.status, 200); assert.equal(reference.body.glyph, item.glyph); references++
      }
    }
  }
  assert.equal(total, 208); assert.equal(references, 142)
  return { total, references }
})
await check('FR401/402/405: every N5 mode and 5/10/20; start creates no attempts', async () => {
  const before = count(); let starts = 0
  for (const script of ['HIRAGANA', 'KATAKANA']) for (const mode of ['READ', 'LISTEN']) for (const n of [5, 10, 20]) {
    const response = await request('/study/kana-quiz', { script, mode, count: n })
    assert.equal(response.status, 200); assert.equal(response.body.questions.length, n); starts++
    for (const question of response.body.questions) {
      assert.equal(question.options.length, 4); assert.equal(new Set(question.options).size, 4)
      assert.ok(kana.some((item) => item.script === script && item.glyph === (question.prompt ?? question.audio_glyph)))
    }
  }
  for (const mode of ['KANJI_MEANING', 'WORD_READING', 'WORD_MEANING', 'MEANING_WORD', 'LISTEN_WORD']) for (const n of [5, 10, 20]) {
    const response = await request('/study/vocabulary-quiz', { level: 'N5', mode, count: n })
    assert.equal(response.status, 200); assert.equal(response.body.questions.length, n); starts++
    for (const question of response.body.questions) assert.equal(new Set(question.options).size, 4)
  }
  assert.equal(count(), before)
  return { starts, recorded: 0 }
})
await check('FR401: targeted Katakana answer, retry and cross-account token', async () => {
  const item = kana.find((item) => item.script === 'KATAKANA' && item.kana_group === 'BASIC')
  const started = await request('/study/kana-quiz', { script: item.script, mode: 'READ', count: 5, item_id: item.id })
  const question = started.body.questions[0]; assert.equal(question.prompt, item.glyph)
  const option = question.options.indexOf(item.romaji); assert.ok(option >= 0)
  assert.equal((await other('/study/kana-quiz/answer', { token: question.token, option_index: option })).status, 400)
  const before = count()
  const grade = await request('/study/kana-quiz/answer', { token: question.token, option_index: option })
  assert.equal(grade.status, 200); assert.equal(grade.body.passed, true)
  assert.deepEqual((await request('/study/kana-quiz/answer', { token: question.token, option_index: (option + 1) % 4 })).body, grade.body)
  assert.equal(count(), before + 1)
  assert.equal((await mastery(item.id)).mastery_level, 1)
  assert.equal((await mastery(item.id, other)).mastery_level, 0)
  return { grade: grade.body, attempts: 1 }
})
await check('FR402/405: all five vocabulary modes grade/store correct answers', async () => {
  const grades = []
  for (const mode of ['KANJI_MEANING', 'WORD_READING', 'WORD_MEANING', 'MEANING_WORD', 'LISTEN_WORD']) {
    const item = vocabulary.find((item) => item.level === 'N5' && item.kind === (mode === 'KANJI_MEANING' ? 'KANJI' : 'WORD'))
    const started = await request('/study/vocabulary-quiz', { level: 'N5', mode, count: 5, item_id: item.id })
    assert.equal(started.status, 200)
    const question = started.body.questions[0]
    const correct = mode === 'WORD_READING' ? item.reading : ['MEANING_WORD', 'LISTEN_WORD'].includes(mode) ? item.glyph : item.meaning
    const option = question.options.indexOf(correct); assert.ok(option >= 0)
    const grade = await request('/study/vocabulary-quiz/answer', { token: question.token, option_index: option })
    assert.equal(grade.status, 200); assert.equal(grade.body.passed, true)
    grades.push({ mode, xp: grade.body.xp_awarded })
  }
  return grades
})
raw(`INSERT INTO mastery(learner_id,item_id,mastery_level,due_on)
 SELECT ${learner},item_id,1,public.vn_date(now()) FROM study_item WHERE item_type='KANA' AND kana_group<>'COMBO'
 ON CONFLICT(learner_id,item_id) DO UPDATE SET due_on=EXCLUDED.due_on;
 INSERT INTO mastery(learner_id,item_id,mastery_level,due_on)
 SELECT ${learner},item_id,3,public.vn_date(now()) FROM study_item WHERE item_type IN ('KANJI','WORD','GRAMMAR')
 ON CONFLICT(learner_id,item_id) DO UPDATE SET mastery_level=3,due_on=EXCLUDED.due_on;`)
await check('FR403: >100 due items, all four types, next page and cursor isolation', async () => {
  const first = await request('/study/review'); assert.equal(first.status, 200); assert.equal(first.body.items.length, 100)
  assert.ok(first.body.next_cursor)
  const all = [...first.body.items], pages = [first.body.items.length]
  let cursor = first.body.next_cursor
  while (cursor) {
    const page = await request('/study/review?cursor=' + encodeURIComponent(cursor))
    assert.equal(page.status, 200); assert.ok(page.body.items.length <= 100)
    assert.notEqual(page.body.next_cursor, cursor)
    all.push(...page.body.items); pages.push(page.body.items.length)
    cursor = page.body.next_cursor
  }
  assert.equal(new Set(all.map((item) => item.item_id)).size, all.length)
  assert.deepEqual([...new Set(all.map((item) => item.item_type))].sort(), ['GRAMMAR', 'KANA', 'KANJI', 'WORD'])
  assert.equal((await other('/study/review?cursor=' + encodeURIComponent(first.body.next_cursor))).status, 400)
  assert.equal(all.length, rows(`SELECT count(*)::int n FROM v_due_item WHERE learner_id=${learner}`)[0].n)
  return { pages, total: all.length }
})
await check('FR404/805: due pass 3 to4 increases N5 percent, early pass keeps mastery', async () => {
  const item = vocabulary.find((item) => item.level === 'N5' && item.kind === 'KANJI')
  const before = (await progress()).scopes.find((scope) => scope.scope_type === 'LEVEL' && scope.scope_key === 'N5')
  async function answer() {
    const question = (await request('/study/vocabulary-quiz', { level: 'N5', mode: 'KANJI_MEANING', count: 5, item_id: item.id })).body.questions[0]
    return request('/study/vocabulary-quiz/answer', { token: question.token, option_index: question.options.indexOf(item.meaning) })
  }
  assert.equal((await answer()).body.passed, true)
  const due = await mastery(item.id); assert.equal(due.mastery_level, 4)
  const after = (await progress()).scopes.find((scope) => scope.scope_type === 'LEVEL' && scope.scope_key === 'N5')
  assert.equal(after.mastered_count, before.mastered_count + 1); assert.ok(after.percent > before.percent)
  await answer(); assert.deepEqual(await mastery(item.id), due)
  return { before, after, due }
})
const writingItem = kana.find((item) => item.glyph.codePointAt(0) === 0x30cb)
const reference = (await guest('/study/writing-reference?item_id=' + writingItem.id)).body
const transcript = reference.strokes.map((stroke) => ({ type: 'STROKE', points: stroke.points }))
const writing = (activity, events = transcript) => ({ client_attempt_id: randomUUID(), item_id: writingItem.id, activity,
  reference_version: reference.reference_version, grader_version: reference.grader_version, events })
await check('FR301/306: TRACE stores +2, leaves mastery unchanged; replay writes once', async () => {
  const before = await mastery(writingItem.id), attempts = count(), input = writing('TRACE')
  const saved = await request('/study/writing-attempts', input)
  assert.equal(saved.status, 201); assert.equal(saved.body.is_passed, null); assert.equal(saved.body.xp_awarded, 2)
  assert.deepEqual(await mastery(writingItem.id), before)
  assert.equal((await request('/study/writing-attempts', input)).status, 200)
  assert.equal(count(), attempts + 1)
  return saved.body
})
await check('FR302/305/306: RECALL correct, third-error hint, fail reset and shared XP cap', async () => {
  const correct = await request('/study/writing-attempts', writing('RECALL'))
  assert.equal(correct.status, 201); assert.equal(correct.body.is_passed, true); assert.equal(correct.body.xp_awarded, 10)
  const wrong = { type: 'STROKE', points: [...reference.strokes[1].points].reverse() }
  const hinted = await request('/study/writing-attempts', writing('RECALL', [transcript[0], wrong, wrong, wrong, transcript[1]]))
  assert.equal(hinted.status, 201); assert.equal(hinted.body.used_hint, true)
  assert.equal(hinted.body.stroke_error_count, 3); assert.equal(hinted.body.is_passed, false)
  assert.equal((await mastery(writingItem.id)).mastery_level, 1)
  const third = await request('/study/writing-attempts', writing('RECALL'))
  assert.equal(third.body.xp_awarded, 10)
  const fourth = await request('/study/writing-attempts', writing('RECALL'))
  assert.equal(fourth.body.xp_awarded, 0)
  return { correct: correct.body, hinted: hinted.body, quotaFourth: fourth.body.xp_awarded }
})
await check('Writing: guest denied, incomplete TRACE rejected without a write; versions checked', async () => {
  const before = count()
  assert.equal((await guest('/study/writing-attempts', writing('RECALL'))).status, 401)
  assert.equal((await request('/study/writing-attempts', writing('TRACE', [transcript[0]]))).status, 400)
  assert.equal((await request('/study/writing-attempts', { ...writing('RECALL'), grader_version: 'old' })).status, 409)
  assert.equal(count(), before)
})
await check('FR503: DUE list/detail/exercises, grading/retry/mastery/filter and user isolation', async () => {
  const item = grammar[0]
  assert.ok((await request('/grammar?level=N5&status=DUE')).body.items.some((point) => point.id === item.id))
  const detail = await request('/grammar/' + item.id); assert.equal(detail.status, 200)
  const exercises = await request('/grammar/' + item.id + '/exercises'); assert.equal(exercises.status, 200)
  const answers = rows(`SELECT q.question_id::text question_id,o.option_no FROM question q JOIN question_option o USING(question_id) JOIN grammar_version g USING(grammar_version_id) WHERE g.item_id=${item.id} AND g.status='PUBLISHED' AND o.is_correct ORDER BY q.sort_order`)
  const input = { client_attempt_id: randomUUID(), version_no: exercises.body.version_no, answers }
  const before = count(), saved = await request('/grammar/' + item.id + '/exercises/submit', input)
  assert.equal(saved.status, 200); assert.equal(saved.body.passed, true); assert.equal(saved.body.xp_awarded, 5)
  assert.equal(saved.body.mastery_level, 4)
  assert.equal((await request('/grammar/' + item.id + '/exercises/submit', input)).body.attempt_id, saved.body.attempt_id)
  assert.equal(count(), before + 1)
  assert.ok(!(await request('/grammar?level=N5&status=DUE')).body.items.some((point) => point.id === item.id))
  assert.ok((await request('/grammar?level=N5&status=MASTERED')).body.items.some((point) => point.id === item.id))
  assert.equal((await mastery(item.id, other)).mastery_level, 0)
  return saved.body
})
await check('FR801/805: persisted progress/streak/due/XP agree with database', async () => {
  const data = await progress()
  const stored = rows(`SELECT coalesce((SELECT total_xp FROM v_learner_xp WHERE learner_id=${learner}),0) xp,(SELECT count(*)::int FROM v_due_item WHERE learner_id=${learner}) due`)[0]
  assert.equal(data.total_xp, stored.xp); assert.equal(data.due_count, stored.due)
  assert.equal(data.current_streak, 1); assert.equal(data.best_streak, 1)
  assert.equal((await progress(other)).total_xp, 0)
  return { xp: data.total_xp, due: data.due_count, streak: data.current_streak }
})
await check('Logout rejects subsequent private requests; public Kana remains readable', async () => {
  assert.equal((await other('/auth/logout', {})).status, 204)
  assert.equal((await other('/study/progress')).status, 401)
  assert.equal((await other('/kana?script=HIRAGANA&group=BASIC')).status, 200)
})
console.log(JSON.stringify({ today, accounts, browserCredential: { email: emails[0], password },
  writingItem: writingItem.id, grammarItem: grammar[1]?.id, learner, learnerB, results }, null, 2))
