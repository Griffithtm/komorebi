import { createServer } from 'vite'
import { fileURLToPath } from 'node:url'

// Isolated browser fixtures; never intercepts requests in the real application tab.
const server = await createServer({ configFile: false,
  root: fileURLToPath(new URL('../', import.meta.url)), oxc: { jsx: { runtime: 'automatic' } },
  server: { host: '127.0.0.1', port: 5175, strictPort: true },
  plugins: [{ name: 'bf02-browser-verification',
    resolveId(id) { if (id === '/__bf02_test.js') return '\0bf02-test' },
    load(id) {
      if (id !== '\0bf02-test') return
      return `import * as React from 'react';
        import { createRoot } from 'react-dom/client';
        import { useStudyProgress } from '/src/features/practice/model/useStudyProgress.js';
        import { useKanaQuiz } from '/src/features/practice/model/useKanaQuiz.js';
        import { useGrammarExercises } from '/src/features/practice/model/useGrammarExercises.js';
        import { KanaQuizPage } from '/src/features/practice/pages/KanaQuizPage.jsx';
        import { LearnerDashboardPage } from '/src/features/practice/pages/StudyProgressPage.jsx';
        import '/src/styles/tokens.css'; import '/src/styles/globals.css';
        (${verify.toString()})(React, createRoot, useStudyProgress, useKanaQuiz, useGrammarExercises, KanaQuizPage, LearnerDashboardPage);`
    },
    configureServer(vite) {
      vite.middlewares.use('/__bf02_tests', async (_request, response) => {
        response.setHeader('Content-Type', 'text/html; charset=utf-8')
        response.end(await vite.transformIndexHtml('/__bf02_tests',
          '<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' +
          '<title>BF-02 browser verification — fixtures</title><h1>BF-02 browser verification</h1>' +
          '<p>Fixture-only tests. No backend/database calls.</p><ol id="results"></ol><p id="summary" role="status">Running…</p>' +
          '<main id="fixture"></main><script type="module" src="/__bf02_test.js"></script></html>'))
      })
    },
  }],
})
await server.listen()
console.info('BF02 fixtures: http://127.0.0.1:5175/__bf02_tests')
process.once('SIGINT', async () => { await server.close(); process.exit(0) })

async function verify(React, createRoot, useStudyProgress, useKanaQuiz, useGrammarExercises, KanaQuizPage, LearnerDashboardPage) {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  const originalFetch = globalThis.fetch
  let root, model, requests = [], passed = 0, failed = 0
  const check = (condition, message) => { if (!condition) throw new Error(message) }
  const act = (action) => React.act(async () => { action() })
  const body = (request) => JSON.parse(request.options.body)
  const pendingFetch = (url, options = {}) => new Promise((resolve, reject) => requests.push({ url, options, resolve, reject }))
  const reply = (request, value, status = 200) => act(() => request.resolve(Response.json(value, { status })))
  const mount = async (component) => {
    if (root) await act(() => root.unmount())
    document.getElementById('fixture').replaceChildren()
    root = createRoot(document.getElementById('fixture'))
    requests = []
    globalThis.fetch = pendingFetch
    await act(() => root.render(React.createElement(component)))
  }
  const test = async (name, action) => {
    const entry = document.createElement('li')
    try { await action(); entry.textContent = 'PASS: ' + name; passed++ }
    catch (error) { entry.textContent = 'FAIL: ' + name + ': ' + error.message; failed++ }
    document.getElementById('results').append(entry)
  }
  const item = (id) => ({ item_id: String(id), item_type: 'KANA', item_text: 'ツ', script: 'KATAKANA',
    level_code: 'INTRO', mastery_level: 1, due_on: '2026-12-15' })
  const questions = { questions: Array.from({ length: 5 }, (_, i) => ({ token: 'ticket-' + i,
    prompt: 'あ', audio_glyph: null, options: ['a', 'i', 'u', 'e'] })) }
  const form = document.createElement('form')
  form.innerHTML = '<input name="script" value="KATAKANA"><input name="mode" value="READ"><input name="count" value="5">'
  const submit = () => model.start({ preventDefault() {}, currentTarget: form })
  await test('Review: load 101+, retain first page on failure, retry same cursor, deduplicate', async () => {
    await mount(() => { model = useStudyProgress('review'); return null })
    await reply(requests[0], { items: Array.from({ length: 100 }, (_, i) => item(i + 1)), next_cursor: 'cursor1' })
    await act(() => { model.loadMore(); model.loadMore() })
    check(requests.length === 2, 'duplicate next-page request')
    await reply(requests[1], { error_code: 'DATABASE_UNAVAILABLE', message: 'Fixture unavailable', request_id: 'test' }, 503)
    check(model.result.items.length === 100 && model.pageFailure, 'lost previous page')
    await act(() => model.loadMore())
    check(requests[2].url === requests[1].url, 'retry changed cursor')
    await reply(requests[2], { items: [item(100), item(101)], next_cursor: null })
    check(model.result.items.length === 101 && !model.result.next_cursor, 'next page lost or duplicated')
  })
  await test('Review: authentication expiry clears private list', async () => {
    await mount(() => { model = useStudyProgress('review'); return null })
    await reply(requests[0], { items: [item(1)], next_cursor: 'cursor1' })
    await act(() => model.loadMore())
    await reply(requests[1], { error_code: 'AUTHENTICATION_REQUIRED', message: 'Sign in', request_id: 'test' }, 401)
    check(model.result === null && model.failure.status === 401, 'expired private list remains visible')
  })
  await test('Review: back-forward restoration refreshes due items', async () => {
    await mount(() => { model = useStudyProgress('review'); return null })
    await reply(requests[0], { items: [item(1)], next_cursor: null })
    await act(() => globalThis.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })))
    check(requests.length === 2 && model.result === null, 'restored stale due list')
    await reply(requests[1], { items: [], next_cursor: null })
    check(model.result.items.length === 0, 'new due list not applied')
  })
  await test('Quiz: old response cannot release new request lock; network retry keeps answer', async () => {
    await mount(() => { model = useKanaQuiz('kana'); return null })
    await act(submit)
    await act(() => model.reset())
    await act(submit)
    await reply(requests[0], questions)
    await act(submit)
    check(requests.length === 2 && model.pending, 'old response released new lock')
    await reply(requests[1], questions)
    await act(() => model.answer(2))
    await act(() => requests[2].reject(new TypeError('Fixture network failure')))
    check(model.error && !model.grade, 'network error became a grade')
    await act(() => model.retry())
    check(JSON.stringify(body(requests[2])) === JSON.stringify(body(requests[3])), 'answer retry changed body')
    await reply(requests[3], { passed: true, correct_index: 2, xp_awarded: 10 })
    check(model.score === 1 && model.xp === 10, 'retry counted twice or lost grade')
  })
  await test('Quiz form: Katakana and item ID preserved; scope change clears target', async () => {
    history.replaceState(null, '', '?type=kana&script=KATAKANA&item_id=9007199254740993')
    await mount(() => React.createElement(KanaQuizPage, { href: (f, s) => '/' + f + '/' + s }))
    check(document.querySelector('select[name="script"]').value === 'KATAKANA', 'wrong default script')
    check(document.querySelector('input[name="item_id"]').value === '9007199254740993', 'lost target ID')
    await act(() => {
      const select = document.querySelector('select[name="script"]')
      select.value = 'HIRAGANA'; select.dispatchEvent(new Event('change', { bubbles: true }))
    })
    check(!document.querySelector('input[name="item_id"]'), 'target survived incompatible scope change')
  })
  await test('Grammar: lost response retry keeps UUID/body; success refresh callback runs once', async () => {
    let refreshed = 0
    await mount(() => { model = useGrammarExercises('42', 1, () => { refreshed++ }); return null })
    await reply(requests[0], { version_no: 1, questions: [1, 2].map((id) => ({ id: String(id),
      type: 'SINGLE_CHOICE', prompt: 'Fixture', options: [1, 2, 3, 4].map((option_no) => ({ option_no, content: String(option_no) })) })) })
    const grammarForm = document.createElement('form')
    grammarForm.innerHTML = '<input name="1" value="1"><input name="2" value="1">'
    const send = () => model.submit({ preventDefault() {}, currentTarget: grammarForm })
    await act(send)
    await act(() => requests[1].reject(new TypeError('Lost fixture response')))
    await act(send)
    check(JSON.stringify(body(requests[1])) === JSON.stringify(body(requests[2])), 'grammar retry changed attempt')
    await reply(requests[2], { attempt_id: '77', passed: true, xp_awarded: 5, mastery_level: 1, due_on: '2026-12-16',
      corrections: [1, 2].map((id) => ({ question_id: String(id), correct_option_no: 1, explanation: null })) })
    check(model.result.passed && refreshed === 1, 'grammar did not refresh once')
  })
  await test('Dashboard: populated level, first unfinished topic, nearest open assignment and streak render', async () => {
    await mount(() => React.createElement(LearnerDashboardPage, { href: (f, s) => '/' + f + '/' + s }))
    const progress = requests.find((r) => r.url === '/api/v1/study/progress')
    await reply(progress, { today: '2026-12-15', daily_goal: 5, passed_today: 2, due_count: 142, total_xp: 50,
      learner_level: 1, current_streak: 3, best_streak: 7, scopes: [
        { scope_type: 'LEVEL', scope_key: 'N5', item_count: 40, mastered_count: 3, percent: 7 },
        { scope_type: 'TOPIC', scope_key: '9', item_count: 40, mastered_count: 3, percent: 7 },
      ] })
    for (const request of requests.filter((r) => r !== progress)) {
      if (request.url.includes('account/me')) await reply(request, { current_level: 'N5' })
      else if (request.url.includes('topics')) await reply(request, { items: [{ id: '9', level: 'N5', name: 'Chủ đề fixture', sort_order: 1, item_count: 40 }] })
      else await reply(request, { items: [{ id: '5', title: 'Bài giao fixture', class_name: 'Lớp fixture', status: 'OPEN',
        submission_status: 'NOT_STARTED', due_at: '2026-12-16T00:00:00Z' }] })
    }
    const text = document.getElementById('fixture').textContent
    for (const expected of ['Chủ đề fixture', 'Bài giao fixture', '142', '3 ngày', '7%'])
      check(text.includes(expected), 'missing dashboard content: ' + expected)
  })
  await test('Dashboard: malformed supporting APIs display errors instead of crashing', async () => {
    await mount(() => React.createElement(LearnerDashboardPage, { href: (f, s) => '/' + f + '/' + s }))
    for (const request of requests) {
      if (request.url.endsWith('/study/progress')) await reply(request, { today: '2026-12-15', daily_goal: 5,
        passed_today: 0, due_count: 0, total_xp: 0, learner_level: 1, current_streak: 0, best_streak: 0, scopes: [] })
      else await reply(request, {})
    }
    check(document.getElementById('fixture').textContent.includes('không hợp lệ'), 'malformed context did not become a visible error')
  })
  globalThis.fetch = originalFetch
  history.replaceState(null, '', '/__bf02_tests')
  document.getElementById('summary').textContent = `${passed} passed; ${failed} failed. Fixture tests only; not backend E2E.`
}
