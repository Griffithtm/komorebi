import { createServer } from 'vite'
import { fileURLToPath } from 'node:url'

// Isolated browser fixtures; never intercepts requests in the real application tab.
const server = await createServer({ configFile: false,
  define: { 'import.meta.env.VITE_PUBLIC_MEDIA_BASE_URL': JSON.stringify('http://127.0.0.1:5175/src/features/practice/assets/audio/') },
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
        import { LearnerDashboardPage, StudyProgressPage } from '/src/features/practice/pages/StudyProgressPage.jsx';
        import { PracticeFlowPage } from '/src/features/practice/pages/PracticeFlowPage.jsx';
        import { useLearningSettings } from '/src/features/practice/model/useLearningSettings.js';
        import { PublicDictionaryDetail } from '/src/features/dictionary/pages/PublicDictionaryDetail.jsx';
        import { MouseWritingPage } from '/src/features/practice/pages/MouseWritingPage.jsx';
        import { usePublishedGrammar } from '/src/features/practice/model/usePublishedGrammar.js';
        import { useDashboardContext } from '/src/features/practice/model/useDashboardContext.js';
        import { AudioCue } from '/src/features/practice/components/AudioCue.jsx';
        import pronunciationCatalogue from '/tests/fixtures/pronunciation-audio.json';
        import '/src/styles/tokens.css'; import '/src/styles/globals.css';
        (${verify.toString()})(React, createRoot, useStudyProgress, useKanaQuiz, useGrammarExercises, KanaQuizPage, LearnerDashboardPage,
          PracticeFlowPage, useLearningSettings, PublicDictionaryDetail, MouseWritingPage, usePublishedGrammar, useDashboardContext, AudioCue, pronunciationCatalogue, StudyProgressPage);`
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

async function verify(React, createRoot, useStudyProgress, useKanaQuiz, useGrammarExercises, KanaQuizPage, LearnerDashboardPage,
  PracticeFlowPage, useLearningSettings, PublicDictionaryDetail, MouseWritingPage, usePublishedGrammar, useDashboardContext, AudioCue, pronunciationCatalogue, StudyProgressPage) {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  const originalFetch = globalThis.fetch
  let root, model, requests = [], passed = 0, failed = 0
  const check = (condition, message) => { if (!condition) throw new Error(message) }
  // Request the whole file like the native player. Some browsers return an empty 204 for a plain MP3 fetch.
  const decodeSample = async (decoder, url) => {
    const response = await originalFetch(url, { headers: { Range: 'bytes=0-' } })
    const bytes = await response.arrayBuffer()
    check(response.ok && bytes.byteLength > 0, 'MP3 download failed (' + response.status + ') ' + url)
    if (response.status === 206) {
      const fullRange = 'bytes 0-' + (bytes.byteLength - 1) + '/' + bytes.byteLength
      check(response.headers.get('Content-Range') === fullRange, 'incomplete MP3 ' + url)
    }
    return decoder.decodeAudioData(bytes)
  }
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
    const errors = [], originalError = console.error
    console.error = (...args) => { errors.push(args.join(' ')); originalError(...args) }
    try {
      await action()
      check(errors.length === 0, 'Console error: ' + errors.join('; '))
      entry.textContent = 'PASS: ' + name; passed++
    }
    catch (error) { entry.textContent = 'FAIL: ' + name + ': ' + error.message; failed++ }
    finally { console.error = originalError }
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
  await test('Quiz: remount restores questions, pending choice and server grades without starting or counting twice', async () => {
    for (const kind of ['kana', 'vocabulary']) {
      const key = 'komorebi:quiz:fixture:' + kind
      sessionStorage.removeItem(key)
      const settings = document.createElement('form')
      settings.innerHTML = '<input name="count" value="5"><input name="mode" value="' +
        (kind === 'kana' ? 'READ' : 'WORD_MEANING') + '"><input name="script" value="HIRAGANA"><input name="level" value="N5">'
      const open = () => mount(() => { model = useKanaQuiz(kind, key); return null })
      const started = { questions: questions.questions.map((question) => ({ ...question, audio_reading: null })) }
      const wrong = { passed: false, correct_index: 0, xp_awarded: 0 }
      const right = { passed: true, correct_index: 1, xp_awarded: 10 }
      try {
        await open()
        await act(() => model.start({ preventDefault() {}, currentTarget: settings }))
        await reply(requests[0], started)
        await act(() => model.answer(2))
        const lost = requests[1]
        check(JSON.parse(sessionStorage.getItem(key)).answers[0] === 2, 'pending choice was not stored before sending')
        await open()
        check(model.restoring && model.pending && body(requests[0]).option_index === 2 &&
          body(requests[0]).token === 'ticket-0', 'F5 replaced pending choice or ticket')
        await reply(requests[0], wrong)
        await reply(lost, right)
        check(model.grade.passed === false && model.score === 0 && model.xp === 0 && model.selectedOption === 2,
          'late response altered restored grade or lost selected option')
        await act(() => model.next())
        await open()
        await reply(requests[0], wrong)
        check(model.index === 1 && model.questions.length === 5 && !model.grade && !model.restoring,
          'F5 lost current question or showed previous feedback')
        await act(() => model.answer(1))
        await reply(requests[1], right)
        await open()
        await reply(requests[0], { message: 'Fixture restore failure' }, 503)
        check(model.error.status === 503 && model.restoring, 'restore failure silently displayed cached scores')
        await act(() => model.retry())
        await reply(requests[1], wrong)
        await reply(requests[2], right)
        check(model.index === 1 && model.grade.passed && model.score === 1 && model.xp === 10,
          'retry/F5 lost or double counted server grades')
        check(requests.every((request) => request.url.endsWith('/answer')), 'restoration started a new quiz')
        for (let i = 2; i < 5; i++) {
          await act(() => model.next())
          await act(() => model.answer(1))
          await reply(requests.at(-1), right)
        }
        await act(() => model.next())
        await open()
        for (let i = 0; i < 5; i++) await reply(requests[i], i === 0 ? wrong : right)
        check(!model.question && model.questions.length === 5 && model.score === 4 && model.xp === 40 && !model.restoring,
          'completed quiz did not restore server totals')
        await open()
        await reply(requests[0], { error_code: 'INVALID_KANA_QUIZ', message: 'Ticket expired' }, 400)
        check(model.error.status === 400 && model.restoring, 'expired ticket trusted cached grades')
        await act(() => model.reset())
        check(!sessionStorage.getItem(key) && !model.questions && !model.restoring, 'reset retained draft')
        await open()
        check(!model.questions && requests.length === 0, 'exited quiz reappeared after F5')
      } finally { sessionStorage.removeItem(key) }
    }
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
      else if (request.url.endsWith('/study/review')) await reply(request, { items: Array.from({ length: 6 }, (_, i) => ({ ...item(i + 1), item_text: 'Ôn thử ' + (i + 1) })), next_cursor: 'more' })
      else await reply(request, { items: [{ id: '5', title: 'Bài giao fixture', class_name: 'Lớp fixture', status: 'OPEN',
        submission_status: 'NOT_STARTED', due_at: '2026-12-16T00:00:00Z' }] })
    }
    const text = document.getElementById('fixture').textContent
    for (const expected of ['Chủ đề fixture', 'Bài giao fixture', '142', '3 ngày', '7%'])
      check(text.includes(expected), 'missing dashboard content: ' + expected)
    check(document.querySelectorAll('[aria-label="Hàng ôn xem trước"] li').length === 5 && !text.includes('Ôn thử 6'), 'preview not limited to five')
    check(!text.includes('Chưa có dữ liệu thống kê chính thức') && !text.includes('nguồn award'), 'placeholder cards remain')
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
  const dashboardProgress = { today: '2026-12-16', daily_goal: 5, passed_today: 6, due_count: 12, total_xp: 499,
    learner_level: 1, current_streak: 3, best_streak: 7, scopes: [
      { scope_type: 'LEVEL', scope_key: 'N4', item_count: 50, mastered_count: 20, percent: 40 },
      { scope_type: 'TOPIC', scope_key: '9', item_count: 50, mastered_count: 20, percent: 40 },
    ] }
  const answerDashboard = async ({ progress = {}, level = 'N4', review = { items: [], next_cursor: null }, assignments = [] } = {}) => {
    for (const request of requests) {
      if (request.url.endsWith('/study/progress')) await reply(request, { ...dashboardProgress, ...progress })
      else if (request.url.endsWith('/study/review')) await reply(request, review)
      else if (request.url.includes('account/me')) await reply(request, { current_level: level, full_name: 'Minh An' })
      else if (request.url.includes('topics')) await reply(request, { items: [{ id: '9', level: 'N4', name: 'Chủ đề N4', sort_order: 1, item_count: 50 }] })
      else await reply(request, { items: assignments })
    }
  }
  await test('Dashboard: personal greeting, overflow goal, XP boundary, capped assignments and level-aware links', async () => {
    const href = (f, s) => '/learner/' + f + '/' + s
    await mount(() => React.createElement(LearnerDashboardPage, { href }))
    await answerDashboard({ assignments: Array.from({ length: 5 }, (_, i) => ({ id: String(i + 1), title: 'Bài gần hạn ' + (i + 1),
      class_name: 'Lớp N4', status: 'OPEN', submission_status: i % 2 ? 'IN_PROGRESS' : 'NOT_STARTED',
      due_at: new Date(Date.now() + (i - 1) * 86400000).toISOString() })).reverse() })
    const panel = document.getElementById('fixture'), text = panel.textContent
    for (const value of ['Minh An', 'Đã vượt mục tiêu 1 mục', 'Còn 1 XP tới cấp 2', 'Còn 30 mục', 'Quá hạn'])
      check(text.includes(value), 'missing dashboard value: ' + value)
    const goal = panel.querySelector('progress[aria-label="Mục học đã đạt"]')
    check(goal.max === 5 && goal.value === 5 && panel.querySelector('dl').textContent.includes('6 / 5'), 'overflow goal was clamped as text or bar exceeds max')
    const tasks = [...panel.querySelectorAll('[aria-label="Bài giao gần hạn"] li')]
    check(tasks.length === 3 && tasks[0].textContent.includes('Bài gần hạn 1') && !text.includes('Bài gần hạn 4'), 'assignment order/limit incorrect')
    const quick = [...panel.querySelectorAll('nav[aria-label="Chọn hoạt động học"] a')]
    check(quick.length === 4, 'missing quick actions')
    for (const link of quick.filter((link) => !link.href.includes('/writing')))
      check(new URL(link.href).searchParams.get('level') === 'N4', 'quick action ignored profile level')
    const topic = [...panel.querySelectorAll('a')].find((link) => link.textContent === 'Tiếp tục chủ đề')
    check(new URL(topic.href).searchParams.get('topic_id') === '9', 'topic action lost ID')
    check(requests.length === 5 && requests.every((request) => !request.options.method), 'dashboard sent writes or redundant requests')
  })
  await test('Dashboard: INTRO, empty queue and completed goals use real empty states and Kana actions', async () => {
    await mount(() => React.createElement(LearnerDashboardPage, { href: (f, s) => '/learner/' + f + '/' + s }))
    await answerDashboard({ level: 'INTRO', progress: { due_count: 0, passed_today: 5, total_xp: 500, learner_level: 2, scopes: [
      { scope_type: 'KANA_TABLE', scope_key: 'HIRAGANA', item_count: 71, mastered_count: 10, percent: 14 },
      { scope_type: 'KANA_TABLE', scope_key: 'KATAKANA', item_count: 71, mastered_count: 0, percent: 0 },
    ] } })
    const panel = document.getElementById('fixture'), text = panel.textContent
    for (const value of ['Nhập môn', 'Hiragana', 'Katakana', 'Đã đạt mục tiêu hôm nay', 'Còn 500 XP tới cấp 3', 'Không còn mục đến hạn', 'không có bài giao'])
      check(text.includes(value), 'missing INTRO/empty state: ' + value)
    check([...panel.querySelectorAll('[aria-label="Việc nên làm tiếp theo"] a')].some((link) => link.href.endsWith('/practice/kana')), 'INTRO next step does not open Kana')
    const quiz = panel.querySelector('nav a')
    check(new URL(quiz.href).searchParams.get('type') === 'kana', 'INTRO quick quiz is not Kana')
  })
  await test('Dashboard: empty due queue recommends the unfinished topic in the profile level', async () => {
    await mount(() => React.createElement(LearnerDashboardPage, { href: (f, s) => '/learner/' + f + '/' + s }))
    await answerDashboard({ progress: { due_count: 0 } })
    const action = document.querySelector('[aria-label="Việc nên làm tiếp theo"] a')
    const url = new URL(action.href)
    check(action.textContent === 'Tiếp tục học' && url.pathname === '/learner/dictionary/topics' &&
      url.searchParams.get('level') === 'N4' && url.searchParams.get('topic_id') === '9', 'next topic action lost level or ID')
  })
  await test('Dashboard: review preview handles loading, retry and expiry independently of summary', async () => {
    await mount(() => React.createElement(LearnerDashboardPage, { href: (f, s) => '/learner/' + f + '/' + s }))
    for (const request of requests) {
      if (request.url.endsWith('/study/progress')) await reply(request, dashboardProgress)
      else if (request.url.endsWith('/study/review')) continue
      else if (request.url.includes('account/me')) await reply(request, { current_level: 'N4' })
      else await reply(request, { items: [] })
    }
    const preview = () => document.querySelector('[aria-label="Hàng ôn xem trước"]')
    check(preview().textContent.includes('Đang tải'), 'preview missing loading state')
    const initial = requests.find((request) => request.url.endsWith('/study/review'))
    await reply(initial, { message: 'Không tải được hàng ôn' }, 503)
    check(preview().textContent.includes('Không tải được hàng ôn') && document.querySelector('dl').textContent.includes('499'), 'preview failure hid summary')
    await act(() => [...preview().querySelectorAll('button')].find((button) => button.textContent === 'Thử lại').click())
    await reply(requests.at(-1), { items: [{ ...item(31), item_text: 'Chữ cần ôn' }], next_cursor: null })
    check(preview().textContent.includes('Chữ cần ôn'), 'retry did not restore preview')
    await act(() => globalThis.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })))
    await reply(requests.filter((request) => request.url.endsWith('/study/progress')).at(-1), dashboardProgress)
    const lastReview = requests.filter((request) => request.url.endsWith('/study/review')).at(-1)
    await reply(lastReview, { message: 'Đăng nhập lại' }, 401)
    check(preview().textContent.includes('Vui lòng đăng nhập') && !preview().textContent.includes('Chữ cần ôn'), 'expired review kept private items')
  })
  await test('Dashboard: Back refreshes account, topics and assignments; late responses stay discarded', async () => {
    await mount(() => { model = useDashboardContext(); return null })
    const answerContext = async (batch, level) => {
      for (const request of batch) await reply(request, request.url.includes('account/me')
        ? { current_level: level } : { items: [] })
    }
    const first = requests.slice()
    await act(() => globalThis.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })))
    check(requests.length === 6 && model.result === null, 'Back did not reload all dashboard context')
    await answerContext(first, 'N5')
    check(model.result === null, 'late pre-Back response restored stale account')
    await answerContext(requests.slice(3), 'N4')
    check(model.result.account.data.current_level === 'N4', 'new account level lost')
    await act(() => globalThis.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })))
    check(requests.length === 9 && model.result === null, 'stale dashboard stayed visible on Back')
    for (const request of requests.slice(6)) await reply(request,
      { error_code: 'AUTHENTICATION_REQUIRED', message: 'Sign in', request_id: 'fixture' }, 401)
    check(model.result.account.error.status === 401 && !model.result.account.data, 'expired account remained visible')
  })
  await test('Grammar: review target opens after leaving DUE, preserves MASTERED and refreshes on Back', async () => {
    history.replaceState(null, '', '?item=42&level=N4&status=MASTERED')
    await mount(() => { model = usePublishedGrammar(); return null })
    check(model.status === 'MASTERED' && requests.length === 2, 'direct target depends on filtered list')
    await reply(requests.find((r) => r.url.includes('?')), { items: [] })
    const point = { id: '42', point_code: 'N4-03', title: 'Target outside filter', level: 'N4', lesson_no: 3, reviewed: true }
    const detail = { ...point, version_no: 1, structure: 'は', explanation: 'Fixture', source: 'SELF', source_note: null, examples: [] }
    await reply(requests.find((r) => r.url.endsWith('/42')), detail)
    check(model.selected.id === '42' && model.detail.data.id === '42', 'target outside filter was lost')
    await act(() => globalThis.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })))
    check(requests.length === 4 && !model.detail.data, 'Back kept stale grammar detail')
    await reply(requests[2], { items: [] })
    await reply(requests[3], { error_code: 'GRAMMAR_NOT_FOUND', message: 'No longer published', request_id: 'fixture' }, 404)
    check(model.selection === '42' && model.detail.error.status === 404, 'hidden target did not expose a recoverable error')
    await act(() => model.changeSelection(''))
    check(!model.detail.data && !model.selection, 'back to list retained old exercise')
  })
  const preferences = { show_furigana: false, show_han_viet: false, show_stroke_hint: false,
    sound_enabled: false, writing_grid: 'PLAIN', current_level: 'N5' }
  const href = (flow, screen) => '/' + (flow ?? 'learner') + '/' + (screen ?? '')
  const click = (label) => {
    const button = [...document.querySelectorAll('#fixture button')].find((item) => item.textContent === label)
    check(button, 'missing button: ' + label)
    button.click()
  }
  await test('Profile level: Quiz, Grammar and Pronunciation honor URL, profile and INTRO; manual choice stays local', async () => {
    const originalSearch = location.search
    try {
      for (const screen of ['quiz', 'grammar', 'pronunciation']) {
        for (const [query, profile, expected] of [
          ['', 'N4', 'N4'], ['', 'N5', 'N5'], ['', 'INTRO', 'N5'], ['', null, 'N5'],
          ['level=N5', 'N4', 'N5'], ['level=N4', 'N5', 'N4'],
        ]) {
          history.replaceState(null, '', '?' + (screen === 'quiz' ? 'type=vocabulary&' : '') + query)
          await mount(() => React.createElement(PracticeFlowPage, { role: 'learner', screen, href }))
          check(requests.length === 1 && requests[0].url === '/api/v1/account/me', 'content loaded before settings')
          await reply(requests[0], { ...preferences, user_id: '42', current_level: profile })
          const select = [...document.querySelectorAll('#fixture select')].find((entry) =>
            [...entry.options].some((option) => option.value === 'N4'))
          check(select?.value === expected, screen + ' default differs from requested/profile level')
          if (screen !== 'quiz') {
            check(new URL(requests[1].url, location.origin).searchParams.get('level') === expected,
              screen + ' first request differs from selected level')
            await reply(requests[1], screen === 'grammar' ? { items: [] } : { items: [], has_more: false })
          }
          const other = expected === 'N4' ? 'N5' : 'N4'
          await act(() => { select.value = other; select.dispatchEvent(new Event('change', { bubbles: true })) })
          if (screen !== 'grammar') {
            await act(() => select.closest('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })))
          }
          const sent = requests.at(-1)
          check((screen === 'quiz' ? body(sent).level : new URL(sent.url, location.origin).searchParams.get('level')) === other,
            screen + ' ignored manual level')
          check(requests.every((request) => !['PATCH', 'PUT'].includes(request.options.method)), 'selection changed account')
        }
      }
    } finally { history.replaceState(null, '', originalSearch) }
  })
  await test('Profile level: malformed profile blocks content; retry starts with the recovered N4 profile', async () => {
    for (const screen of ['quiz', 'grammar', 'pronunciation']) {
      history.replaceState(null, '', '?')
      await mount(() => React.createElement(PracticeFlowPage, { role: 'learner', screen, href }))
      await reply(requests[0], { ...preferences, current_level: 'N3' })
      check(document.getElementById('fixture').textContent.includes('Không thể tải cài đặt học') && requests.length === 1,
        screen + ' silently used a default after invalid profile')
      await act(() => click('Thử lại cài đặt học'))
      await reply(requests[1], { ...preferences, current_level: 'N4' })
      const select = [...document.querySelectorAll('#fixture select')].find((entry) =>
        [...entry.options].some((option) => option.value === 'N4'))
      check(select?.value === 'N4', screen + ' did not use retried profile')
    }
  })
  await test('Profile level: restored vocabulary tickets survive a profile change without creating a new quiz', async () => {
    const originalSearch = location.search
    history.replaceState(null, '', '?type=vocabulary')
    const key = 'komorebi:quiz:42:vocabulary:quiz:' + location.search
    const saved = { questions: questions.questions.map((question) => ({ ...question, audio_reading: null })),
      mode: 'KANJI_MEANING', index: 0, answers: questions.questions.map(() => null) }
    sessionStorage.setItem(key, JSON.stringify(saved))
    try {
      for (const currentLevel of ['N5', 'N4']) {
        await mount(() => React.createElement(PracticeFlowPage, { role: 'learner', screen: 'quiz', href }))
        await reply(requests[0], { ...preferences, user_id: '42', current_level: currentLevel })
        check(document.getElementById('fixture').textContent.includes('Câu 1/5') && requests.length === 1,
          'profile change reset a saved quiz or fetched new tickets')
        check(sessionStorage.getItem(key) === JSON.stringify(saved), 'saved tickets changed')
      }
    } finally { sessionStorage.removeItem(key); history.replaceState(null, '', originalSearch) }
  })
  await test('Review: overdue/today counts, combined filters, empty state and pagination keep due items intact', async () => {
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh',
      year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())
    const yesterday = new Date(Date.parse(today) - 86400000).toISOString().slice(0, 10)
    const dueItem = (id, date, type = 'KANA') => ({ ...item(id), due_on: date, item_type: type,
      item_text: 'Fixture ' + id, level_code: type === 'KANA' ? 'INTRO' : 'N5', script: type === 'KANA' ? 'KATAKANA' : null })
    await mount(() => React.createElement(StudyProgressPage, { screen: 'review', href }))
    await reply(requests[0], { items: [dueItem(1, yesterday), dueItem(2, today, 'WORD')], next_cursor: 'cursor1' })
    const panel = document.getElementById('fixture')
    const select = panel.querySelector('select')
    const filter = (value) => act(() => { select.value = value; select.dispatchEvent(new Event('change', { bubbles: true })) })
    const rows = () => [...panel.querySelectorAll('li')].map((row) => row.textContent)
    check(panel.textContent.includes('1 mục quá hạn · 1 mục đến hạn hôm nay (trong các mục đã tải)'), 'partial counts not labelled')
    await filter('TODAY')
    check(rows().length === 1 && rows()[0].includes('Fixture 2'), 'today includes overdue item')
    await act(() => click('Kana'))
    check(rows().length === 0 && panel.textContent.includes('Không có mục phù hợp với bộ lọc'), 'combined empty filter not explained')
    await filter('OVERDUE')
    check(rows().length === 1 && rows()[0].includes('Fixture 1'), 'overdue and kind filters not combined')
    await act(() => click('Tải thêm mục đến hạn'))
    await reply(requests[1], { message: 'Fixture pagination failure' }, 503)
    check(rows().length === 1 && select.value === 'OVERDUE', 'load failure lost filtered items')
    await act(() => click('Thử tải tiếp'))
    await reply(requests[2], { items: [dueItem(3, today), dueItem(4, today, 'WORD')], next_cursor: null })
    check(panel.textContent.includes('1 mục quá hạn · 3 mục đến hạn hôm nay.') &&
      !panel.textContent.includes('(trong các mục đã tải)'), 'full counts not updated')
    check(select.value === 'OVERDUE' && rows().length === 1, 'pagination reset filters')
    await filter('TODAY')
    check(rows().length === 1 && rows()[0].includes('Fixture 3'), 'newly loaded today item missing')
    await act(() => click('Tất cả'))
    check(rows().length === 3, 'type reset did not preserve date filter')
    await filter('ALL')
    check(rows().length === 4, 'date reset lost overdue items')
    check(requests.length === 3 && requests.every((request) => !request.options.method), 'filters wrote progress or fetched separately')
  })
  await test('Quiz page and five-question game keep the current question and feedback after remount', async () => {
    const search = '?type=kana&script=KATAKANA'
    for (const game of [false, true]) {
      const key = `komorebi:quiz:987654321:kana:${game ? 'game' : 'quiz'}:${search}`
      sessionStorage.removeItem(key)
      history.replaceState(null, '', search)
      const open = () => mount(() => React.createElement(KanaQuizPage, { href, game, settings: { user_id: '987654321' } }))
      try {
        await open()
        await act(() => document.querySelector('#fixture form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })))
        await reply(requests[0], questions)
        await open()
        const text = () => document.getElementById('fixture').textContent
        check(text().includes('Câu 1/5') && !document.querySelector('#fixture form') && requests.length === 0,
          'unanswered quiz returned to setup or fetched new tickets')
        await act(() => click('i'))
        await reply(requests[0], { passed: true, correct_index: 1, xp_awarded: 10 })
        await open()
        check(text().includes('Đang khôi phục lượt quiz'), 'restoration loading state missing')
        await reply(requests[0], { passed: true, correct_index: 1, xp_awarded: 10 })
        check(text().includes('Bạn đã chọn: i') && text().includes('Đúng'), 'submitted feedback or selected answer missing')
        await act(() => click('Câu tiếp theo'))
        check(text().includes('Câu 2/5'), 'restored quiz cannot continue')
        await act(() => click('Thoát lượt quiz'))
        check(document.querySelector('#fixture form') && !sessionStorage.getItem(key), 'exit did not clear saved round')
      } finally { sessionStorage.removeItem(key) }
    }
    history.replaceState(null, '', '')
  })
  await test('FR-107: guest reads no account; learner settings refresh and retry without defaults', async () => {
    await mount(() => { model = useLearningSettings(false); return null })
    check(requests.length === 0 && model.data.sound_enabled, 'guest queried account or has no preview settings')
    await mount(() => { model = useLearningSettings(true); return null })
    check(model.loading && !model.data, 'learner received settings before account response')
    await reply(requests[0], preferences)
    check(model.data.sound_enabled === false && model.data.writing_grid === 'PLAIN', 'lost false account flags')
    await act(() => globalThis.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })))
    check(requests.length === 2 && !model.data, 'restored stale preferences')
    await reply(requests[1], { message: 'Fixture service error' }, 503)
    check(model.error.status === 503 && !model.data, 'failed settings became guest defaults')
    await act(() => model.retry())
    await reply(requests[2], { ...preferences, sound_enabled: true })
    check(model.data.sound_enabled && !model.error, 'retry did not apply new preferences')
  })
  await test('Listening stays usable for a legacy account with sound disabled', async () => {
    history.replaceState(null, '', '?type=kana&mode=LISTEN')
    await mount(() => React.createElement(PracticeFlowPage, { role: 'learner', screen: 'quiz', href }))
    await reply(requests[0], preferences)
    const form = document.querySelector('#fixture form')
    check(!form.querySelector('button[type="submit"]').disabled, 'legacy sound flag blocked listening')
    await act(() => form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })))
    check(requests.length === 2 && body(requests[1]).mode === 'LISTEN', 'listen request was blocked')
    await reply(requests[1], questions)
  })
  const entry = { item: { id: '9007199254740993', kind: 'WORD', text: '学校', reading: 'がっこう', level: 'N5' },
    meanings_vi: [], examples: [], audio_key: null, kanji_parts: [] }
  await test('FR-404: dictionary uses personal mastery, retries failure and keeps string target ID', async () => {
    await mount(() => React.createElement(PublicDictionaryDetail, { id: entry.item.id, role: 'learner', href, selectEntry() {} }))
    await reply(requests[0], entry)
    check(requests[1].url === '/api/v1/study/items/' + entry.item.id + '/mastery', 'missing mastery request')
    await reply(requests[1], { message: 'Fixture mastery error' }, 503)
    check(!document.getElementById('fixture').textContent.includes('Mức thuộc 0'), 'failure became mastery zero')
    await act(() => click('Thử lại tiến độ'))
    await reply(requests[2], { mastery_level: 4, due_on: '2026-12-23' })
    const container = document.getElementById('fixture')
    check(container.textContent.includes('Mức thuộc 4/5') && container.textContent.includes('23/12/2026'), 'mastery/due date missing')
    const link = [...container.querySelectorAll('a')].find((item) => item.textContent === 'Làm quiz')
    const query = new URL(link.href).searchParams
    check(query.get('item_id') === entry.item.id && query.get('type') === 'vocabulary' &&
      query.get('mode') === 'WORD_MEANING', 'detail quiz lost target/mode')
  })
  await test('FR-404/BR-11: guest dictionary reads no private mastery', async () => {
    await mount(() => React.createElement(PublicDictionaryDetail, { id: entry.item.id, role: 'guest', href, selectEntry() {} }))
    await reply(requests[0], { message: 'Fixture login required' }, 401)
    check(requests.length === 1, 'guest queried private mastery')
    check(!document.getElementById('fixture').textContent.includes('Mức thuộc'), 'guest saw private mastery')
    check(document.getElementById('fixture').textContent.includes('Đăng nhập để xem chi tiết từ vựng'), 'missing guest login prompt')
  })
  await test('FR-107: settings failure offers retry; preview initializes actual account grid and sound', async () => {
    history.replaceState(null, '', '?preview=1')
    await mount(() => React.createElement(PracticeFlowPage, { role: 'learner', screen: 'writing', href }))
    await reply(requests[0], { message: 'Fixture settings error' }, 503)
    check(!document.querySelector('#fixture input[name="writing-grid"]'), 'error rendered default writer preferences')
    await act(() => click('Thử lại cài đặt học'))
    await reply(requests[1], preferences)
    check(document.querySelector('#fixture input[name="writing-grid"][value="PLAIN"]').checked, 'account grid not applied')
    check(!document.querySelector('#fixture input[type="checkbox"]'), 'sound toggle still rendered')
    check(document.getElementById('fixture').textContent.includes('chính thức chưa khả dụng'), 'preview claimed real writing completion')
    check(!requests.some((request) => request.options.method === 'POST'), 'preview wrote an attempt')
  })
  await test('FR-107/503: grammar examples and exercise prompts/options respect account furigana', async () => {
    history.replaceState(null, '', '?item=42&level=N5')
    await mount(() => React.createElement(PracticeFlowPage, { role: 'learner', screen: 'grammar', href }))
    await reply(requests[0], preferences)
    await reply(requests.find((request) => request.url.startsWith('/api/v1/grammar?')), {
      items: [{ id: '42', point_code: 'N5-01', title: 'Grammar fixture', level: 'N5', lesson_no: 1, reviewed: true }],
    })
    await reply(requests.find((request) => request.url === '/api/v1/grammar/42'), {
      id: '42', point_code: 'N5-01', title: 'Grammar fixture', level: 'N5', lesson_no: 1, version_no: 1, reviewed: true,
      structure: 'は', explanation: 'Test only', source: 'SELF', source_note: null,
      examples: [{ id: '1', sentence_ja: '{日本|にほん}です。', meaning_vi: 'Test only', source: 'SELF', source_ref: null }],
    })
    await reply(requests.find((request) => request.url.endsWith('/42/mastery')), { mastery_level: 0, due_on: null })
    await reply(requests.find((request) => request.url.endsWith('/42/exercises')), {
      version_no: 1, questions: [{ id: '1', type: 'SINGLE_CHOICE', prompt: '{学校|がっこう}です。',
        options: [1, 2, 3, 4].map((option_no) => ({ option_no, content: '{学生|がくせい}' + option_no })) }],
    })
    const container = document.getElementById('fixture')
    check(!container.querySelector('ruby'), 'hidden furigana remained in example, prompt or options')
    check(container.textContent.includes('日本です。') && container.textContent.includes('学校です。') &&
      container.textContent.includes('学生'), 'hiding readings lost Japanese text')
  })
  await test('FR-201: Kana plays actual bundled SVG in order and respects reduced motion', async () => {
    await mount(() => React.createElement(PracticeFlowPage, { role: 'guest', screen: 'kana', href }))
    await reply(requests[0], { items: [{ id: '1', glyph: 'あ', romaji: 'a', row_no: 1, col_no: 1,
      stroke_svg_key: 'kanjivg/03042.svg' }] })
    await act(() => document.querySelector('#fixture button[aria-pressed="false"][class*="tile"]').click())
    const asset = requests.find((request) => request.url.includes('03042.svg'))
    check(asset, 'no bundled SVG loaded')
    const svg = await originalFetch(asset.url, asset.options)
    check(svg.ok, 'bundled SVG unavailable')
    const contents = await svg.text()
    await act(() => asset.resolve(new Response(contents, { status: svg.status, headers: svg.headers })))
    check(document.querySelector('#fixture svg[aria-label="Thứ tự nét Hiragana あ"] path'),
      'stroke view did not parse actual asset: ' + document.getElementById('fixture').textContent)
    const originalMatchMedia = globalThis.matchMedia
    try {
      globalThis.matchMedia = () => ({ matches: false })
      await act(() => click('Xem thứ tự nét'))
      check(document.getElementById('fixture').textContent.includes('Nét 1/3'), 'first stroke not shown')
      await React.act(async () => { await new Promise((resolve) => setTimeout(resolve, 820)) })
      check(document.getElementById('fixture').textContent.includes('Nét 2/3'), 'did not advance one stroke')
      await React.act(async () => { await new Promise((resolve) => setTimeout(resolve, 820)) })
      check(document.getElementById('fixture').textContent.includes('Nét 3/3'), 'did not reach final stroke')
      await React.act(async () => { await new Promise((resolve) => setTimeout(resolve, 820)) })
      check(![...document.querySelectorAll('#fixture button')].some((button) => button.textContent === 'Dừng'), 'playback did not stop after one pass')
      check(!document.getElementById('fixture').textContent.includes('Xem lại từ đầu'), 'old reset button remains')
      await act(() => click('Xem thứ tự nét'))
      check(document.getElementById('fixture').textContent.includes('Nét 1/3'), 'replay did not restart at first stroke')
      await act(() => click('Nét tiếp'))
      check(document.getElementById('fixture').textContent.includes('Nét 2/3'), 'manual next failed during playback')
      await act(() => click('Nét trước'))
      check(document.getElementById('fixture').textContent.includes('Nét 1/3'), 'manual previous failed')
      await React.act(async () => { await new Promise((resolve) => setTimeout(resolve, 820)) })
      check(document.getElementById('fixture').textContent.includes('Nét 1/3'), 'manual step did not stop automatic playback')
      globalThis.matchMedia = () => ({ matches: true })
      await act(() => click('Xem thứ tự nét'))
      check(document.getElementById('fixture').textContent.includes('Nét 1/3'), 'reduced motion did not start at first stroke')
      await React.act(async () => { await new Promise((resolve) => setTimeout(resolve, 820)) })
      check(document.getElementById('fixture').textContent.includes('Nét 2/3'), 'reduced motion blocked automatic steps')
      await act(() => click('Nét tiếp'))
      check(document.getElementById('fixture').textContent.includes('Nét 3/3'), 'manual step did not advance')
      check(document.querySelectorAll('#fixture svg g[aria-label="Số thứ tự nét"] text').length === 3, 'stroke numbers missing')
      check(document.querySelector('#fixture svg g[aria-label="Số thứ tự nét"] text').getAttribute('x') === '22.51', 'number position ignored KanjiVG data')
    } finally { globalThis.matchMedia = originalMatchMedia }
  })
  await test('FR-201: Katakana detail uses its own SVG, never the Hiragana reference', async () => {
    await mount(() => React.createElement(PracticeFlowPage, { role: 'guest', screen: 'kana', href }))
    await act(() => click('Katakana'))
    await reply(requests.find((r) => r.url.includes('script=KATAKANA')), { items: [{ id: '73', glyph: 'イ', romaji: 'i', row_no: 1, col_no: 2,
      stroke_svg_key: 'kanjivg/030a4.svg' }] })
    await act(() => document.querySelector('#fixture button[class*="tile"]').click())
    const asset = requests.find((r) => r.url.includes('030a4.svg'))
    check(asset && !requests.some((r) => r.url.includes('03044.svg')), 'Katakana loaded a Hiragana asset')
    const response = await originalFetch(asset.url, asset.options)
    const contents = await response.text()
    await act(() => asset.resolve(new Response(contents, { status: response.status, headers: response.headers })))
    check(document.querySelectorAll('#fixture svg[aria-label="Thứ tự nét Katakana イ"] path[data-stroke]').length === 2,
      'Katakana stroke view mismatch: ' + document.getElementById('fixture').textContent)
  })
  const writingReference = { item_id: '42', item_type: 'KANA', glyph: '一', reference_version: 'fixture-reference',
    grader_version: 'writing-mouse-v2-candidate', strokes: [{ index: 0,
      points: Array.from({ length: 32 }, (_, i) => [.1 + .7 * i / 31, .5]) }] }
  async function mountWriting(role, settings = preferences, reference = writingReference) {
    history.replaceState(null, '', '?item_id=' + reference.item_id)
    await mount(() => React.createElement(MouseWritingPage, { role, href, settings }))
    await reply(requests.find((r) => r.url.includes('writing-reference')), reference)
    if (role !== 'guest') await reply(requests.find((r) => r.url.endsWith('/' + reference.item_id + '/mastery')), { mastery_level: 0, due_on: null })
  }
  async function drawMouse({ reversed = false, pointerType = 'mouse', cancel = false, y = .5 } = {}) {
    const board = document.querySelector('#fixture svg[aria-label="Ô viết bằng chuột trái"]')
    const rect = board.getBoundingClientRect()
    // Synthetic pointer dispatch tests the React handlers; native pointer capture is tested separately by hand.
    board.setPointerCapture = () => {}; board.releasePointerCapture = () => {}
    const dispatch = (type, x) => board.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 7,
      pointerType, isPrimary: true, button: 0, clientX: rect.left + rect.width * x, clientY: rect.top + rect.height * y }))
    await act(() => dispatch('pointerdown', reversed ? .8 : .1))
    await act(() => dispatch(cancel ? 'pointercancel' : 'pointerup', reversed ? .1 : .8))
  }
  await test('Writing mouse-only: ignores touch/pen/cancel, advances correct stroke, guest never writes', async () => {
    sessionStorage.removeItem('komorebi:writing:guest:42')
    await mountWriting('guest')
    await drawMouse({ pointerType: 'touch' }); await drawMouse({ pointerType: 'pen' }); await drawMouse({ cancel: true })
    check(document.getElementById('fixture').textContent.includes('Đúng 0/1 nét'), 'non-mouse/cancel counted')
    await drawMouse()
    check(document.getElementById('fixture').textContent.includes('Đúng 1/1 nét'), 'correct mouse stroke did not advance')
    await act(() => click('Kết thúc lượt luyện'))
    check(!requests.some((r) => r.options.method === 'POST'), 'guest submitted a writing attempt')
    check(!document.getElementById('fixture').textContent.includes('Đã lưu:'), 'guest saw saved result')
    sessionStorage.removeItem('komorebi:writing:guest:42')
  })
  await test('Writing F5: restore completed strokes, errors/hints/grid/mode; pending and confirmed requests keep UUID', async () => {
    const settings = { ...preferences, user_id: '9870001' }
    const key = 'komorebi:writing:9870001:42'
    const reference = { ...writingReference, strokes: [...writingReference.strokes,
      { index: 1, points: writingReference.strokes[0].points.map(([x]) => [x, .8]) }] }
    sessionStorage.removeItem(key)
    const text = () => document.getElementById('fixture').textContent
    const select = (label) => document.querySelector('#fixture select[id="' +
      [...document.querySelectorAll('#fixture label')].find((node) => node.textContent === label)?.htmlFor + '"]')
    const change = (node, value) => act(() => { node.value = value; node.dispatchEvent(new Event('change', { bubbles: true })) })
    try {
      await mountWriting('learner', settings, reference)
      await change(select('Chế độ viết'), 'RECALL')
      await change(select('Lưới viết'), 'PLAIN')
      for (let i = 0; i < 3; i++) await drawMouse({ reversed: true })
      await drawMouse()
      await mountWriting('learner', settings, reference)
      check(text().includes('Đúng 1/2 nét') && text().includes('Lỗi: 3') && text().includes('Đã dùng gợi ý'), 'F5 lost progress/errors/hint')
      check(select('Chế độ viết').value === 'RECALL' && select('Lưới viết').value === 'PLAIN', 'F5 lost mode/grid')
      check(!requests.some((request) => request.options.method === 'POST'), 'F5 auto submitted an unfinished draft')
      await drawMouse({ y: .8 })
      await act(() => click('Kết thúc và lưu lượt'))
      const first = requests.find((request) => request.url.endsWith('writing-attempts'))
      const result = { practice_attempt_id: '81', client_attempt_id: body(first).client_attempt_id, item_id: '42',
        activity: 'RECALL', is_passed: false, stroke_error_count: 3, used_hint: true, xp_awarded: 0, practiced_at: '2026-12-16T03:00:00Z' }
      await mountWriting('learner', settings, reference)
      check(text().includes('Đúng 2/2 nét') && !text().includes('Đã lưu:'), 'F5 lost final strokes or trusted cached result')
      await reply(first, result, 201)
      check(!text().includes('Đã lưu:'), 'old response modified restored writer')
      await act(() => click('Xác nhận lại lượt đã gửi'))
      const replay = requests.find((request) => request.url.endsWith('writing-attempts'))
      check(replay.options.body === first.options.body, 'F5 changed request UUID/transcript')
      await reply(replay, { message: 'Fixture save failure' }, 503)
      await act(() => click('Gửi lại cùng lượt'))
      const retry = requests.filter((request) => request.url.endsWith('writing-attempts')).at(-1)
      check(retry.options.body === first.options.body, 'network retry changed restored request')
      await reply(retry, result)
      check(text().includes('Đã lưu: Chưa đạt'), 'server result not shown')
      await mountWriting('learner', settings, reference)
      check(!text().includes('Đã lưu:'), 'restored cached grade/XP instead of server confirmation')
      await act(() => click('Bắt đầu lượt mới'))
      await mountWriting('learner', settings, reference)
      check(text().includes('Đúng 0/2 nét') && !text().includes('Xác nhận lại lượt đã gửi'), 'new round restored old transcript/UUID')
      await drawMouse()
      await mountWriting('learner', settings, { ...reference, reference_version: 'changed' })
      check(text().includes('Mẫu nét đã thay đổi') && text().includes('Đúng 0/2 nét'), 'reference change restored incompatible strokes')
      await mountWriting('learner', { ...settings, user_id: '9870002' }, reference)
      check(text().includes('Đúng 0/2 nét'), 'another account inherited the draft')
      const catalogue = requests.filter((request) => request.url.startsWith('/api/v1/kana?'))
      for (let i = 0; i < catalogue.length; i++) await reply(catalogue[i], { items: i === 0 ?
        [{ id: '43', glyph: '二', romaji: 'ni', row_no: 1, col_no: 1 }] : [] })
      await change(select('Chữ Kana'), '43')
      check(new URLSearchParams(location.search).get('item_id') === '43', 'selected character not retained in URL')
      await mount(() => React.createElement(MouseWritingPage, { role: 'learner', href, settings: { ...settings, user_id: '9870002' } }))
      const selectedReference = requests.find((request) => request.url.includes('writing-reference'))
      check(selectedReference.url.endsWith('item_id=43'), 'F5 reopened initial character instead of selected one')
      await reply(selectedReference, { ...reference, item_id: '43', glyph: '二' })
      await reply(requests.find((request) => request.url.endsWith('/43/mastery')), { mastery_level: 0, due_on: null })
    } finally {
      for (const entry of [key, 'komorebi:writing:9870002:42', 'komorebi:writing:9870002:43']) sessionStorage.removeItem(entry)
    }
  })
  await test('Writing Recall: third failure reveals hint, save failure retains body/UUID, retry trusts server and refreshes mastery', async () => {
    await mountWriting('learner')
    const mode = [...document.querySelectorAll('#fixture select')].find((s) => s.value === 'TRACE')
    await act(() => { mode.value = 'RECALL'; mode.dispatchEvent(new Event('change', { bubbles: true })) })
    check(!document.querySelector('#fixture svg polyline'), 'Recall displayed initial guides')
    await drawMouse({ reversed: true }); await drawMouse({ reversed: true }); await drawMouse({ reversed: true })
    check(document.getElementById('fixture').textContent.includes('Lỗi: 3') &&
      document.getElementById('fixture').textContent.includes('Đã dùng gợi ý'), 'automatic hint/error counter missing')
    await drawMouse()
    await act(() => click('Kết thúc và lưu lượt'))
    const first = requests.find((r) => r.url.endsWith('writing-attempts'))
    check(first && body(first).events.length === 4 && !('xp_awarded' in body(first)), 'transcript missing or client supplied grade')
    await reply(first, { message: 'Fixture unavailable' }, 503)
    check(!document.getElementById('fixture').textContent.includes('Đã lưu:'), '503 became saved success')
    await act(() => click('Gửi lại cùng lượt'))
    const retry = requests.filter((r) => r.url.endsWith('writing-attempts'))[1]
    check(retry.options.body === first.options.body, 'retry changed UUID or body')
    await reply(retry, { practice_attempt_id: '81', client_attempt_id: body(first).client_attempt_id, item_id: '42',
      activity: 'RECALL', is_passed: false, stroke_error_count: 3, used_hint: true, xp_awarded: 0, practiced_at: '2026-12-15T03:00:00Z' }, 201)
    check(document.getElementById('fixture').textContent.includes('Đã lưu: Chưa đạt'), 'server result missing')
    check(requests.filter((r) => r.url.endsWith('/42/mastery')).length === 2, 'mastery not refreshed after save')
    await reply(requests.filter((r) => r.url.endsWith('/42/mastery'))[1], { mastery_level: 0, due_on: null })
  })
  await test('Writing version conflict reloads canonical reference and starts a fresh attempt', async () => {
    await mountWriting('learner')
    await drawMouse()
    await act(() => click('Kết thúc và lưu lượt'))
    const first = requests.find((r) => r.url.endsWith('writing-attempts'))
    await reply(first, { error_code: 'WRITING_REFERENCE_CHANGED', message: 'Fixture reference changed' }, 409)
    await act(() => click('Tải mẫu mới và bắt đầu lại'))
    const reload = requests.filter((r) => r.url.includes('writing-reference'))[1]
    check(reload, 'version conflict did not reload reference')
    await reply(reload, { ...writingReference, reference_version: 'fixture-new-reference' })
    await reply(requests.filter((r) => r.url.endsWith('/42/mastery'))[1], { mastery_level: 0, due_on: null })
    check(document.getElementById('fixture').textContent.includes('Đúng 0/1 nét'), 'reload retained old drawing')
    await drawMouse()
    await act(() => click('Kết thúc và lưu lượt'))
    const second = requests.filter((r) => r.url.endsWith('writing-attempts'))[1]
    check(body(first).client_attempt_id !== body(second).client_attempt_id && body(second).reference_version === 'fixture-new-reference',
      'new reference reused old attempt/version')
    await reply(second, { message: 'Fixture gate closed' }, 503)
  })
  await test('FR-904: Kana game uses five real quiz questions and server answer, ignoring vocabulary URL scope', async () => {
    history.replaceState(null, '', '?type=vocabulary&mode=LISTEN_WORD&item_id=999')
    await mount(() => React.createElement(PracticeFlowPage, { role: 'learner', screen: 'game', href }))
    await reply(requests[0], preferences)
    await act(() => click('Thử thách 5 câu'))
    check(document.getElementById('fixture').textContent.includes('Trò chơi Kana · 5 câu'), 'game stayed demo')
    check(document.querySelectorAll('#fixture input[name="count"]').length === 1, 'game offered non-five count')
    check(!document.querySelector('#fixture input[name="item_id"]'), 'game retained vocabulary target')
    const script = document.querySelector('#fixture select[name="script"]')
    await act(() => { script.value = 'KATAKANA'; script.dispatchEvent(new Event('change', { bubbles: true })) })
    await act(() => click('Chơi 5 câu Kana'))
    const start = requests.find((r) => r.url.endsWith('/kana-quiz'))
    check(start && body(start).script === 'KATAKANA' && body(start).mode === 'READ' && body(start).count === 5,
      'game did not use canonical quiz request')
    await reply(start, questions)
    await act(() => click('a'))
    const answer = requests.find((r) => r.url.endsWith('/kana-quiz/answer'))
    check(answer && body(answer).token === 'ticket-0', 'game graded locally instead of server')
    await reply(answer, { passed: true, correct_index: 0, xp_awarded: 10 })
    check(document.getElementById('fixture').textContent.includes('Đúng. Đáp án'), 'game omitted server feedback')
    for (let i = 1; i < 5; i++) {
      await act(() => click('Câu tiếp theo'))
      await act(() => click('a'))
      const nextAnswer = requests.filter((r) => r.url.endsWith('/kana-quiz/answer')).at(-1)
      check(body(nextAnswer).token === 'ticket-' + i, 'game lost server ticket order')
      await reply(nextAnswer, { passed: true, correct_index: 0, xp_awarded: 10 })
    }
    await act(() => click('Xem kết quả'))
    check(document.getElementById('fixture').textContent.includes('Đúng 5/5 câu · +50 XP'), 'game result did not sum server replies')
  })
  await test('FR-904 guest: server authentication failure never falls back to local game scores', async () => {
    history.replaceState(null, '', '')
    await mount(() => React.createElement(PracticeFlowPage, { role: 'guest', screen: 'game', href }))
    check(requests.length === 1 && requests[0].url.startsWith('/api/v1/kana?'), 'guest read private account settings')
    await act(() => click('Thử thách 5 câu'))
    await act(() => click('Chơi 5 câu Kana'))
    await reply(requests[1], { error_code: 'AUTHENTICATION_REQUIRED', message: 'Fixture login required' }, 401)
    check(document.getElementById('fixture').textContent.includes('Đăng nhập để tiếp tục quiz'), 'game did not expose authentication error')
    check(!document.getElementById('fixture').textContent.includes('Kết quả'), 'guest got local fallback result')
    check(!document.querySelector('#fixture form'), 'expired session still exposes an active quiz form')
  })
  await test('Grammar: selected lesson, level and filter survive remount like F5', async () => {
    history.replaceState(null, '', '?level=N4&status=DUE')
    await mount(() => { model = usePublishedGrammar(); return null })
    await act(() => model.changeSelection('42'))
    check(new URLSearchParams(location.search).get('item') === '42', 'selection was not saved to URL')
    await mount(() => { model = usePublishedGrammar(); return null })
    check(model.selection === '42' && model.level === 'N4' && model.status === 'DUE', 'F5 lost selected grammar')
    await act(() => model.changeSelection(''))
    check(!new URLSearchParams(location.search).has('item'), 'list link retained detail URL')
  })
  await test('Grammar: F5 keeps draft and sent attempt token; replay uses server result', async () => {
    const storageKey = 'komorebi:grammar:88001:42:1'
    sessionStorage.removeItem(storageKey)
    const exercises = { version_no: 1, questions: [{ id: '1', type: 'SINGLE_CHOICE', prompt: 'Draft fixture',
      options: [1, 2, 3, 4].map((option_no) => ({ option_no, content: String(option_no) })) }] }
    const component = () => { model = useGrammarExercises('42', 1, undefined, '88001'); return null }
    await mount(component); await reply(requests[0], exercises)
    await act(() => model.changeAnswer({ target: { name: '1', value: '2' } }))
    await mount(component); await reply(requests[0], exercises)
    check(model.answers['1'] === 2, 'F5 lost chosen answer')
    const form = document.createElement('form'); form.innerHTML = '<input name="1" value="2">'
    const send = () => model.submit({ preventDefault() {}, currentTarget: form })
    await act(send)
    const firstAttempt = body(requests[1])
    await reply(requests[1], { attempt_id: '77', passed: true, xp_awarded: 5, mastery_level: 1, due_on: '2026-12-17',
      corrections: [{ question_id: '1', correct_option_no: 2, explanation: null }] })
    await mount(component); await reply(requests[0], exercises)
    check(model.submitted && !model.result && model.submission.client_attempt_id === firstAttempt.client_attempt_id,
      'F5 invented a result or lost submitted token')
    await act(send)
    check(JSON.stringify(body(requests[1])) === JSON.stringify(firstAttempt), 'replay became a new scored attempt')
    await reply(requests[1], { attempt_id: '77', passed: true, xp_awarded: 5, mastery_level: 1, due_on: '2026-12-17',
      corrections: [{ question_id: '1', correct_option_no: 2, explanation: null }] })
    check(model.result.attempt_id === '77', 'saved result did not come from server')
    sessionStorage.removeItem(storageKey)
  })
  await test('Pronunciation: catalogue error/retry, dynamic detail audio and pagination', async () => {
    await mount(() => React.createElement(PracticeFlowPage, { role: 'guest', screen: 'pronunciation', href }))
    check(requests.length === 1 && requests[0].url.includes('kind=WORD'), 'pronunciation did not query catalogue')
    await reply(requests[0], { message: 'Fixture unavailable' }, 503)
    await act(() => click('Thử lại'))
    await reply(requests[1], { items: [{ id: '99', kind: 'WORD', text: '学校', reading: 'がっこう', meaning_vi: 'Trường từ API' }], has_more: true })
    check(document.getElementById('fixture').textContent.includes('Trường từ API'), 'catalogue data was replaced by fixed examples')
    await act(() => click('Luyện phát âm từ này'))
    const detailRequest = requests.find((r) => r.url.endsWith('/dictionary/items/99'))
    check(detailRequest, 'selection did not load audio metadata')
    await reply(detailRequest, { item: { id: '99', kind: 'WORD', text: '学校', reading: 'がっこう' }, audio_key: null })
    check(document.querySelector('#fixture audio'), 'sample did not use available bundled audio')
    check(document.activeElement.textContent === '学校', 'selected audio remained below the list without focus')
    await act(() => click('Trang sau'))
    const page = requests.at(-1)
    check(page.url.includes('offset=12'), 'next page did not use catalogue pagination')
    await reply(page, { items: [], has_more: false })
    check(document.getElementById('fixture').textContent.includes('Không có từ phù hợp'), 'empty catalogue missing')
  })
  await test('Flashcards: flip, next, shuffle, change script; never posts scores', async () => {
    await mount(() => React.createElement(PracticeFlowPage, { role: 'guest', screen: 'game', href }))
    await reply(requests[0], { items: [
      { id: '1', glyph: 'あ', romaji: 'a', row_no: 1, col_no: 1 },
      { id: '2', glyph: 'い', romaji: 'i', row_no: 1, col_no: 2 },
    ] })
    const card = () => document.querySelector('#fixture button[aria-label="Lật thẻ xem cách đọc"], #fixture button[aria-label="Ẩn cách đọc"]')
    check(card().textContent === 'あ', 'reading exposed before flip')
    await act(() => card().click())
    check(card().textContent.includes('a') && document.querySelector('#fixture audio'), 'flip lacks reading/audio')
    await act(() => click('Thẻ tiếp'))
    check(card().textContent === 'い', 'next retained old answer')
    await act(() => click('Trộn thẻ'))
    check(card().getAttribute('aria-pressed') === 'false', 'shuffle retained revealed answer')
    const script = document.querySelector('#fixture select')
    await act(() => { script.value = 'KATAKANA'; script.dispatchEvent(new Event('change', { bubbles: true })) })
    await reply(requests.at(-1), { items: [{ id: '73', glyph: 'イ', romaji: 'i', row_no: 1, col_no: 2 }] })
    check(card().textContent === 'イ', 'script change retained old deck')
    check(!requests.some((r) => r.options.method === 'POST'), 'self-assessed flashcards awarded progress')
  })
  await test('Kana matching: wrong/correct pairs, audio, completion, reset, script change and retry never write progress', async () => {
    const catalogue = ['あ', 'い', 'う', 'え', 'お', 'か'].map((glyph, index) => ({ id: String(index + 1), glyph,
      romaji: ['a', 'i', 'u', 'e', 'o', 'ka'][index], row_no: 1, col_no: index + 1 }))
    await mount(() => React.createElement(PracticeFlowPage, { role: 'guest', screen: 'game', href }))
    await reply(requests[0], { items: catalogue })
    await act(() => click('Ghép cặp Kana–romaji'))
    await reply(requests.at(-1), { items: catalogue })
    const panel = document.getElementById('fixture')
    const group = (name) => panel.querySelector('[aria-label="' + name + '"]')
    const button = (name, text) => [...group(name).querySelectorAll('button')].find((node) => node.textContent.trim() === text)
    check(group('Chọn chữ Kana').querySelectorAll('button').length === 6 && !panel.querySelector('audio'), 'round did not start with six silent pairs')
    await act(() => button('Chọn romaji', 'i').click())
    await act(() => button('Chọn chữ Kana', 'あ').click())
    check(panel.textContent.includes('Sai 1 lần') && panel.textContent.includes('Chưa đúng'), 'mismatch not counted')
    await React.act(async () => { await new Promise((resolve) => setTimeout(resolve, 1100)) })
    check(!panel.textContent.includes('Thời gian 0 giây'), 'clock did not start on selection')
    for (const entry of catalogue) {
      await act(() => button('Chọn chữ Kana', entry.glyph).click())
      await act(() => button('Chọn romaji', entry.romaji).click())
    }
    check(panel.textContent.includes('Đã ghép 6/6') && panel.textContent.includes('Hoàn thành!'), 'completion missing')
    check(group('Chọn chữ Kana').querySelectorAll('button:disabled').length === 6 &&
      group('Chọn romaji').querySelectorAll('button:disabled').length === 6, 'matched pair remained clickable')
    const audio = panel.querySelector('audio')
    check(audio?.autoplay && audio.src.includes('kana-0304b'), 'correct match did not use shared Kana MP3')
    const finished = panel.textContent
    await React.act(async () => { await new Promise((resolve) => setTimeout(resolve, 1100)) })
    check(panel.textContent === finished, 'clock continued after completion')
    await act(() => click('Chơi lượt mới'))
    check(panel.textContent.includes('Đã ghép 0/6') && panel.textContent.includes('Sai 0 lần') &&
      panel.textContent.includes('Thời gian 0 giây') && !panel.querySelector('audio'), 'restart retained old round')
    const select = panel.querySelector('select')
    await act(() => { select.value = 'KATAKANA'; select.dispatchEvent(new Event('change', { bubbles: true })) })
    await reply(requests.at(-1), { message: 'Fixture Kana error' }, 503)
    check(panel.textContent.includes('Fixture Kana error') && !group('Chọn chữ Kana'), 'failed script load retained old round')
    await act(() => click('Thử lại'))
    await reply(requests.at(-1), { items: [] })
    check(panel.textContent.includes('Bảng này chưa có học liệu'), 'empty catalogue missing')
    await act(() => { select.value = 'HIRAGANA'; select.dispatchEvent(new Event('change', { bubbles: true })) })
    await reply(requests.at(-1), { items: catalogue.slice(0, 1) })
    await act(() => button('Chọn romaji', 'a').click())
    await act(() => button('Chọn chữ Kana', 'あ').click())
    check(panel.textContent.includes('Đã ghép 1/1'), 'small catalogue or reverse selection failed')
    check(requests.every((request) => !request.options.method && request.url.startsWith('/api/v1/kana?')), 'matching wrote scores or private progress')
  })
  await test('Pronunciation: API audio_key is primary; MP3 and device voice fallbacks; retry restores API', async () => {
    await mount(() => React.createElement(PracticeFlowPage, { role: 'guest', screen: 'pronunciation', href }))
    const item = { id: '99', kind: 'WORD', text: '人', reading: 'ひと', meaning_vi: 'người' }
    await reply(requests[0], { items: [item], has_more: false })
    await act(() => click('Luyện phát âm từ này'))
    await reply(requests.find((request) => request.url.endsWith('/dictionary/items/99')), {
      item, audio_key: 'word-04eba.mp3', kanji_parts: [],
    })
    const audio = () => document.querySelector('#fixture audio')
    const primary = audio().src
    check(primary === 'http://127.0.0.1:5175/src/features/practice/assets/audio/word-04eba.mp3', 'API audio_key was ignored')
    const decodedPrimary = await decodeSample(new OfflineAudioContext(1, 1, 48000), primary)
    check(decodedPrimary.duration > .2, 'API media URL did not return playable audio')
    await act(() => audio().dispatchEvent(new Event('error')))
    check(audio() && audio().src !== primary && audio().src.includes('word-04eba'), 'API failure did not switch to bundled MP3')
    check(document.getElementById('fixture').textContent.includes('Đã chuyển sang MP3 dự phòng'), 'backup source was not explained')
    await act(() => click('Thử lại âm thanh từ kho'))
    check(audio().src === primary, 'retry did not return to API source')
    await act(() => audio().dispatchEvent(new Event('error')))
    await act(() => audio().dispatchEvent(new Event('error')))
    check(!audio() && [...document.querySelectorAll('#fixture button')].some((button) => button.textContent === 'Nghe phát âm'),
      'all file errors did not expose device voice')
    await act(() => click('Thử lại tệp âm thanh'))
    check(audio()?.src === primary, 'file retry remained stuck on device voice')
  })
  await test('Audio: native controls keep usable width inside a flex row and narrow cards', async () => {
    for (const width of [200, 320]) {
      await mount(() => React.createElement('div', { style: { display: 'flex', flexWrap: 'wrap', width } },
        React.createElement(AudioCue, { item: { kind: 'kana', glyph: 'か' } })))
      const bounds = document.querySelector('#fixture audio').getBoundingClientRect()
      check(bounds.width >= 180 && bounds.width <= width && bounds.height >= 40, 'audio controls collapsed: ' + bounds.width)
    }
  })
  await test('Audio: all current catalogue words decode as non-silent Japanese samples without device voices', async () => {
    const decoder = new OfflineAudioContext(1, 1, 48000)
    for (const item of pronunciationCatalogue) {
      await mount(() => React.createElement(AudioCue, { item: { ...item, kind: 'word', speechText: item.reading } }))
      const audio = document.querySelector('#fixture audio')
      check(audio, 'missing bundled audio for ' + item.glyph)
      const decoded = await decodeSample(decoder, audio.src)
      check(decoded.duration > .2 && decoded.getChannelData(0).some((value) => Math.abs(value) > .01), 'silent/invalid MP3 for ' + item.glyph)
    }
  })
  if (root) await act(() => root.unmount())
  globalThis.fetch = originalFetch
  history.replaceState(null, '', '/__bf02_tests')
  document.getElementById('summary').textContent = `${passed} passed; ${failed} failed. Fixture tests only; not backend E2E.`
}
