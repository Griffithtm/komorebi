import assert from 'node:assert/strict'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { startQuiz, answerQuiz } from '../src/features/practice/api/kanaQuizApi.js'

const kinds = ['kana', 'vocabulary']
const startError = { message: 'Máy chủ trả câu hỏi quiz không hợp lệ.' }
const gradeError = { message: 'Máy chủ trả kết quả quiz không hợp lệ.' }
const settings = (kind, count = 5) => kind === 'kana'
  ? { script: 'HIRAGANA', mode: 'READ', count } : { level: 'N5', mode: 'WORD_MEANING', count }
const question = (kind) => ({ token: 'opaque fixture', prompt: '  学  ', audio_glyph: null,
  options: ['a', 'i', 'u', 'e'], ...(kind === 'vocabulary' ? { audio_reading: null, audio_key: null } : {}) })

// Explicit test-only page; no production API mocks or testing dependencies.
// Run from frontend: node tests/quiz-response.test.js --browser
if (process.argv.includes('--browser')) {
  const { createServer } = await import('vite')
  const server = await createServer({
    configFile: false, root: fileURLToPath(new URL('../', import.meta.url)),
    oxc: { jsx: { runtime: 'automatic' } },
    define: { 'import.meta.env.VITE_PUBLIC_MEDIA_BASE_URL': JSON.stringify('https://media.example.test/') },
    server: { host: '127.0.0.1', port: 5175, strictPort: true },
    plugins: [{
      name: 'a04-component-tests',
      resolveId(id) { if (id === '/__a04_test.js') return '\0a04-test' },
      load(id) {
        if (id === '\0a04-test') return `import * as React from 'react';
          import { createRoot } from 'react-dom/client';
          import { useKanaQuiz } from '/src/features/practice/model/useKanaQuiz.js';
          import { KanaQuizPage } from '/src/features/practice/pages/KanaQuizPage.jsx';
          import '/src/styles/tokens.css'; import '/src/styles/globals.css';
          (${browserTests.toString()})(React,createRoot,useKanaQuiz,KanaQuizPage);`
      },
      configureServer(vite) {
        vite.middlewares.use('/__a04_tests', async (_request, response) => {
          response.setHeader('Content-Type', 'text/html; charset=utf-8')
          response.end(await vite.transformIndexHtml('/__a04_tests',
            '<!doctype html><html lang="vi"><meta charset="utf-8"><title>A04 component tests — fixtures only</title>' +
            '<h1>A04 component tests — fixtures only</h1><p>Không kết nối Backend hoặc Database.</p>' +
            '<ol id="results"></ol><p id="summary" role="status">Đang chạy…</p><main id="fixture"></main>' +
            '<script type="module" src="/__a04_test.js"></script></html>'))
        })
      },
    }],
  })
  await server.listen()
  console.info('A04 fixture-only component tests: http://127.0.0.1:5175/__a04_tests')
  process.once('SIGINT', async () => { await server.close(); process.exit(0) })
} else for (const kind of kinds) {
  test(`QG01 ${kind}: valid start preserves declared values for 5/10/20 questions`, async (t) => {
    let payload
    t.mock.method(globalThis, 'fetch', async () => Response.json(payload))
    for (const count of [5, 10, 20]) {
      payload = { questions: Array.from({ length: count }, () => ({ ...question(kind),
        ...(kind === 'vocabulary' ? { audio_reading: ' がく ' } : {}),
      })) }
      assert.deepEqual(await startQuiz(kind, settings(kind, count)), payload)
    }
  })

  test(`QG02 ${kind}: required nullable fields cannot be omitted`, async (t) => {
    let payload = {}
    t.mock.method(globalThis, 'fetch', async () => Response.json(payload))
    await assert.rejects(startQuiz(kind, settings(kind)), startError)
    for (const field of Object.keys(question(kind))) {
      const item = question(kind)
      delete item[field]
      payload = { questions: [item] }
      await assert.rejects(startQuiz(kind, settings(kind)), startError)
    }
  })

  test(`QG03 ${kind}: rejects invalid root/questions/item structures and the whole mixed batch`, async (t) => {
    let payload
    t.mock.method(globalThis, 'fetch', async () => Response.json(payload))
    for (payload of [null, [], 'x', 1, true, { questions: null }, { questions: {} }, { questions: 'x' },
      ...[null, [], 'x', 1, true].map((value) => ({ questions: [question(kind), value] }))]) {
      await assert.rejects(startQuiz(kind, settings(kind)), startError)
    }
  })

  test(`QG04 ${kind}: rejects incorrect question field types without coercion or fake error metadata`, async (t) => {
    let payload
    t.mock.method(globalThis, 'fetch', async () => Response.json(payload))
    for (const field of Object.keys(question(kind)).filter((key) => key !== 'options')) {
      for (const value of [0, false, {}, [], ...(field === 'token' ? [null] : [])]) {
        payload = { questions: [{ ...question(kind), [field]: value }] }
        await assert.rejects(startQuiz(kind, settings(kind)), (error) => {
          assert.equal(error.message, startError.message)
          for (const key of ['status', 'error_code', 'request_id']) assert.equal(Object.hasOwn(error, key), false)
          return true
        })
      }
    }
  })

  test(`QG05 ${kind}: requires exactly four string options`, async (t) => {
    let options
    t.mock.method(globalThis, 'fetch', async () => Response.json({ questions: [{ ...question(kind), options }] }))
    for (options of [null, {}, 'abcd', [], ['a', 'b', 'c'], ['a', 'b', 'c', 'd', 'e'],
      ...[null, 1, false, {}].map((value) => ['a', 'b', 'c', value])]) {
      await assert.rejects(startQuiz(kind, settings(kind)), startError)
    }
  })

  test(`QG06 ${kind}: accepts permissive contract cases and projects only declared fields`, async (t) => {
    let payload = { questions: [] }
    t.mock.method(globalThis, 'fetch', async () => Response.json(payload))
    assert.deepEqual(await startQuiz(kind, settings(kind)), payload)
    for (const token of ['', 'x'.repeat(4096)]) {
      for (const prompt of [null, '', '  学  ']) {
        for (const audio_glyph of [null, '', ' あ ']) {
          const declared = { ...question(kind), token, prompt, audio_glyph, options: ['', '', '重複', '重複'],
            ...(kind === 'vocabulary' ? { audio_reading: prompt } : {}),
          }
          payload = { ignored: true, questions: [{ ...declared, extra: { untrusted: true },
            ...(kind === 'kana' ? { audio_reading: { untrusted: true } } : {}) }] }
          const result = await startQuiz(kind, settings(kind))
          assert.deepEqual(result, { questions: [declared] })
          assert.equal(Object.hasOwn(result.questions[0], 'audio_reading'), kind === 'vocabulary')
        }
      }
    }
  })

  test(`QG07 ${kind}: answer accepts boolean/integer boundaries and exact XP enum`, async (t) => {
    let payload
    t.mock.method(globalThis, 'fetch', async () => Response.json(payload))
    for (const passed of [false, true]) for (const correct_index of [0, 1, 2, 3]) for (const xp_awarded of [0, 10]) {
      payload = { passed, correct_index, xp_awarded }
      assert.deepEqual(await answerQuiz(kind, 'opaque', 0), payload)
    }
  })

  test(`QG08 ${kind}: rejects missing/invalid grade fields and values`, async (t) => {
    const valid = { passed: true, correct_index: 1, xp_awarded: 10 }
    let payload
    t.mock.method(globalThis, 'fetch', async () => Response.json(payload))
    const missing = Object.keys(valid).map((field) => { const value = { ...valid }; delete value[field]; return value })
    for (payload of [null, [], 'x', {}, ...missing,
      ...['false', 0, 1, null, {}].map((passed) => ({ ...valid, passed })),
      ...[-1, 4, 1.5, '1', true, null].map((correct_index) => ({ ...valid, correct_index })),
      ...[-1, 1, 5, 20, '10', true, null].map((xp_awarded) => ({ ...valid, xp_awarded }))]) {
      await assert.rejects(answerQuiz(kind, 'opaque', 0), gradeError)
    }
  })

  test(`QG09 ${kind}: keeps server first-grade/XP-cap authority and drops unknown grade fields`, async (t) => {
    let payload = { passed: false, correct_index: 0, xp_awarded: 0, extra: 1000 }
    t.mock.method(globalThis, 'fetch', async () => Response.json(payload))
    assert.deepEqual(await answerQuiz(kind, 'opaque', 0), { passed: false, correct_index: 0, xp_awarded: 0 })
    payload = { passed: true, correct_index: 3, xp_awarded: 0 }
    assert.deepEqual(await answerQuiz(kind, 'opaque', 0), payload)
  })

  test(`QG10 ${kind}: preserves HTTP/network/malformed-JSON errors for start and answer`, async (t) => {
    let respond
    const request = t.mock.method(globalThis, 'fetch', async () => respond())
    for (const call of [() => startQuiz(kind, settings(kind)), () => answerQuiz(kind, 'opaque', 0)]) {
      for (const status of [400, 401, 403, 409, 503, 500]) {
        const body = { error_code: 'FIXTURE_ERROR', message: 'Lỗi fixture.', request_id: 'a04-fixture' }
        respond = () => Response.json(body, { status })
        const count = request.mock.callCount()
        await assert.rejects(call(), { ...body, status })
        assert.equal(request.mock.callCount(), count + 1)
      }
      respond = () => new Response('<html>error</html>', { status: 503 })
      await assert.rejects(call(), { status: 503, message: 'Không thể hoàn tất yêu cầu.' })
      respond = () => new Response('{', { status: 503, headers: { 'Content-Type': 'application/json' } })
      await assert.rejects(call(), { status: 503, message: 'Không thể hoàn tất yêu cầu.' })
      respond = () => new Response('{', { headers: { 'Content-Type': 'application/json' } })
      await assert.rejects(call(), { status: 200, message: 'Máy chủ trả dữ liệu không hợp lệ.' })
      respond = () => { throw new TypeError('offline') }
      await assert.rejects(call(), { status: null, message: 'Không thể kết nối đến máy chủ.' })
    }
  })

  test(`QG11 ${kind}: keeps both operation requests unchanged and adds no finish/retry request`, async (t) => {
    const selected = kind === 'kana' ? { script: 'KATAKANA', mode: 'LISTEN', count: 20 }
      : { level: 'N4', mode: 'WORD_READING', count: 10 }
    const endpoint = '/api/v1/study/' + (kind === 'kana' ? 'kana-quiz' : 'vocabulary-quiz')
    const calls = []
    t.mock.method(globalThis, 'fetch', async (url, options) => {
      assert.equal(options.method, 'POST')
      assert.equal(options.headers.get('X-Komorebi-Request'), '1')
      assert.equal(options.headers.get('Content-Type'), 'application/json')
      calls.push({ url, body: JSON.parse(options.body) })
      return Response.json(url.endsWith('/answer') ? { passed: false, correct_index: 0, xp_awarded: 0 } : { questions: [] })
    })
    await startQuiz(kind, selected)
    await answerQuiz(kind, 'opaque:/+== ticket', 3)
    assert.deepEqual(calls, [{ url: endpoint, body: selected },
      { url: endpoint + '/answer', body: { token: 'opaque:/+== ticket', option_index: 3 } }])
  })
}

async function browserTests(React, createRoot, useKanaQuiz, KanaQuizPage) {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  const fixture = document.getElementById('fixture')
  const summary = document.getElementById('summary')
  const results = document.getElementById('results')
  const originalFetch = globalThis.fetch
  const check = (condition, message) => { if (!condition) throw new Error(message) }
  const step = async (action) => { await React.act(async () => { action() }) }
  const modes = ['KANJI_MEANING', 'WORD_READING', 'WORD_MEANING', 'MEANING_WORD', 'LISTEN_WORD']
  const makeBatch = (kind, count = 5, override = {}) => ({ questions: Array.from({ length: count }, (_, i) => ({
    token: 'ticket:' + i, prompt: '学', audio_glyph: null, options: ['a', 'i', 'u', 'e'],
    ...(kind === 'vocabulary' ? { audio_reading: null, audio_key: null } : {}), ...override,
  })) })
  let root, model, requests
  async function cleanup() { if (root) await step(() => root.unmount()); root = null }
  async function mount({ kind = 'kana', mode = kind === 'kana' ? 'READ' : 'WORD_MEANING', count = 5, probe = false, query } = {}) {
    await cleanup()
    requests = []
    globalThis.fetch = (url, options) => new Promise((resolve, reject) => {
      check(url.startsWith('/api/v1/study/') && options.method === 'POST', 'Unexpected non-quiz HTTP request')
      requests.push({ url, body: JSON.parse(options.body), resolve, reject })
    })
    history.replaceState(null, '', '/__a04_tests?' + (query ?? new URLSearchParams({ type: kind, mode, level: 'N5' })))
    function Probe() {
      model = useKanaQuiz(kind)
      return React.createElement('form', { onSubmit: model.start },
        ...Object.entries(kind === 'kana' ? { script: 'HIRAGANA', mode, count } : { level: 'N5', mode, count })
          .map(([name, value]) => React.createElement('input', { key: name, name, defaultValue: value })),
        React.createElement('button', { type: 'submit' }, 'Start probe'))
    }
    root = createRoot(fixture)
    await step(() => root.render(React.createElement(React.StrictMode, null, probe ? React.createElement(Probe) : React.createElement(KanaQuizPage, {
      href: (flow, screen, role = 'learner') => '/' + role + '/' + flow + '/' + screen,
    }))))
    if (!probe) {
      fixture.querySelector('select[name="mode"]').value = mode
      fixture.querySelector('input[name="count"][value="' + count + '"]').checked = true
    }
  }
  const start = () => step(() => fixture.querySelector('form').requestSubmit())
  async function reply(body, status = 200) {
    await step(() => requests.at(-1).resolve(Response.json(body, { status })))
  }
  const button = (text) => {
    const value = Array.from(fixture.querySelectorAll('button')).find((element) => element.textContent === text)
    check(Boolean(value), 'Missing button: ' + text)
    return value
  }
  const unchangedStart = () => check(model.questions === null && model.mode === null && model.index === 0 &&
    model.grade === null && model.score === 0 && model.xp === 0 && !model.pending, 'Rejected start changed quiz state')
  const cases = [
    ['QC01 Valid starts for all 7 modes and 5/10/20 current form choices', async () => {
      for (const kind of ['kana', 'vocabulary']) for (const mode of kind === 'kana' ? ['READ', 'LISTEN'] : modes) {
        for (const count of [5, 10, 20]) {
          await mount({ kind, mode, count })
          await start()
          check(requests[0].body.mode === mode && requests[0].body.count === count, 'Form choices were not sent')
          const listening = mode === 'LISTEN' || mode === 'LISTEN_WORD'
          await reply(makeBatch(kind, count, listening ? { prompt: null, audio_glyph: kind === 'kana' ? 'あ' : '学校' } : {}))
          check(fixture.textContent.includes('Câu 1/' + count) && !fixture.querySelector('[role="alert"]'), 'Valid quiz did not render')
        }
      }
      await mount({ kind: 'vocabulary', mode: 'MEANING_WORD', count: 10, query: 'mode=word-meaning&level=N5' })
      fixture.querySelector('select[name="level"]').value = 'N4'
      await start()
      check(JSON.stringify(requests[0].body) === JSON.stringify({ level: 'N4', mode: 'MEANING_WORD', count: 10 }), 'Legacy preset overrode current form')
      await reply(makeBatch('vocabulary', 10))
    }],
    ['QC02 Malformed start rejects before state updates and unlocks pending', async () => {
      for (const kind of ['kana', 'vocabulary']) {
        const missing = makeBatch(kind)
        delete missing.questions[0].token
        for (const payload of [null, {}, { questions: [null] }, missing,
          makeBatch(kind, 5, { options: ['a', 'b', 'c'] })]) {
          await mount({ kind, probe: true })
          await start(); await reply(payload)
          unchangedStart()
          check(model.error?.message === 'Máy chủ trả câu hỏi quiz không hợp lệ.', 'Schema error was hidden')
          check(!Object.hasOwn(model.error, 'error_code') && !Object.hasOwn(model.error, 'status'), 'Fake backend metadata')
        }
      }
    }],
    ['QC03 U01 rejects zero/short/long/mismatched batches using submitted count', async () => {
      for (const kind of ['kana', 'vocabulary']) for (const [count, received] of [[5, 0], [5, 4], [5, 6], [10, 5], [20, 10]]) {
        await mount({ kind, count, probe: true })
        await start(); await reply(makeBatch(kind, received))
        unchangedStart()
        check(model.error?.message.includes('không khớp'), 'Count mismatch not distinguished from schema error')
      }
    }],
    ['QC04 U02 matches renderer branches without changing nullable/text values', async () => {
      for (const kind of ['kana', 'vocabulary']) {
        for (const invalid of [{ prompt: null, audio_glyph: null }, { prompt: '', audio_glyph: ' \t' },
          { prompt: ' \n', audio_glyph: 'あ' }]) {
          await mount({ kind, probe: true })
          await start(); await reply(makeBatch(kind, 5, invalid))
          unchangedStart()
          check(model.error?.message === 'Câu hỏi chưa có nội dung để hiển thị hoặc nghe.', 'UI readiness error not distinct')
        }
        for (const valid of [{ prompt: ' 学 ', audio_glyph: null }, { prompt: null, audio_glyph: 'あ' },
          { prompt: '', audio_glyph: 'あ' }]) {
          await mount({ kind, probe: true })
          await start(); await reply(makeBatch(kind, 5, valid))
          check(model.questions?.length === 5 && !model.error && model.question.prompt === valid.prompt &&
            model.question.audio_glyph === valid.audio_glyph, 'Valid nullable input changed or rejected')
        }
      }
    }],
    ['QC05 Bad answer preserves prior totals/question/token and never retries automatically', async () => {
      for (const kind of ['kana', 'vocabulary']) {
        await mount({ kind, probe: true })
        await start(); await reply(makeBatch(kind))
        await step(() => model.answer(0)); await reply({ passed: true, correct_index: 3, xp_awarded: 10 })
        await step(() => model.next())
        const current = model.question
        for (const bad of [null, {}, { passed: 'false', correct_index: 1, xp_awarded: 0 },
          { passed: false, correct_index: 9, xp_awarded: 0 }, { passed: true, correct_index: 1, xp_awarded: '10' }]) {
          const count = requests.length
          await step(() => model.answer(1)); await reply(bad)
          check(model.score === 1 && model.xp === 10 && model.grade === null && model.index === 1 &&
            model.question === current && requests.at(-1).body.token === current.token && !model.pending,
          'Malformed grade changed score/XP/question or left pending locked')
          check(requests.length === count + 1 && model.error, 'Unexpected auto-retry or hidden error')
        }
        await step(() => model.answer(1)); await reply({ passed: false, correct_index: 1, xp_awarded: 0 })
        check(model.grade.passed === false && model.score === 1 && model.xp === 10, 'Client regraded first-result response')

        await mount({ kind })
        await start(); await reply(makeBatch(kind))
        await step(() => button('a').click()); await reply({ passed: true, correct_index: 0, xp_awarded: 10 })
        await step(() => button('Câu tiếp theo').click())
        await step(() => button('a').click()); await reply({ passed: true, correct_index: 0, xp_awarded: '10' })
        check(fixture.textContent.includes('Câu 2/5') && fixture.querySelector('[role="alert"]') &&
          !fixture.querySelector('[role="status"]') && button('a').disabled && !button('Thử lại câu trả lời').disabled,
        'Bad answer crashed the real page, displayed a grade, or prevented retrying the original answer')
      }
    }],
    ['QC06 Full quiz aggregates only server grades/XP; no finish request', async () => {
      for (const kind of ['kana', 'vocabulary']) {
        await mount({ kind, mode: kind === 'kana' ? 'READ' : 'WORD_MEANING' })
        await start(); await reply(makeBatch(kind))
        const grades = [[true, 10], [true, 0], [false, 0], [true, 10], [false, 0]]
        for (let i = 0; i < grades.length; i += 1) {
          await step(() => button('a').click())
          check(requests.at(-1).body.token === 'ticket:' + i, 'Wrong question submitted')
          await reply({ passed: grades[i][0], correct_index: i % 4, xp_awarded: grades[i][1] })
          await step(() => button(i === 4 ? 'Xem kết quả' : 'Câu tiếp theo').click())
        }
        check(fixture.textContent.includes('Đúng 3/5 câu · +20 XP') && requests.length === 6, 'Wrong totals or extra finish request')
      }
    }],
    ['QC07 Existing error/login UI handles schema/readiness/HTTP/network failures without crashing', async () => {
      for (const issue of ['schema', 'count', 'display', 401, 403, 409, 503, 'network', 'json']) {
        await mount()
        await start()
        if (issue === 'network') await step(() => requests.at(-1).reject(new TypeError('offline')))
        else if (issue === 'json') await step(() => requests.at(-1).resolve(new Response('{', { headers: { 'Content-Type': 'application/json' } })))
        else await reply(issue === 'schema' ? { questions: [null] } : issue === 'count' ? { questions: [] } :
          issue === 'display' ? makeBatch('kana', 5, { prompt: null, audio_glyph: null }) :
            { error_code: 'FIXTURE_ERROR', message: 'Lỗi fixture A04.', request_id: 'a04-fixture' }, typeof issue === 'number' ? issue : 200)
        check(!fixture.textContent.includes('Kết quả'), 'Failure finished quiz')
        if ([401, 403].includes(issue)) check(!fixture.querySelector('form'), 'Unauthorized quiz form remained active')
        else check(!button('Bắt đầu quiz').disabled, 'Failure left pending locked')
        if (issue === 401) check(fixture.querySelector('a[href="/guest/account/login"]'), 'Missing login handling')
        else check(fixture.querySelector('[role="alert"]')?.textContent, 'Missing existing error alert')
      }
    }],
    ['QC08 Projection protects Kana from extra reading and preserves vocabulary nullable reading', async () => {
      for (const kind of ['kana', 'vocabulary']) {
        const override = { prompt: null, audio_glyph: kind === 'kana' ? 'あ' : '学校',
          audio_reading: kind === 'kana' ? { untrusted: true } : null }
        await mount({ kind, probe: true })
        await start(); await reply(makeBatch(kind, 5, override))
        check(Object.hasOwn(model.question, 'audio_reading') === (kind === 'vocabulary'), 'Undeclared Kana field reached consumer')
        if (kind === 'vocabulary') check(model.question.audio_reading === null, 'Nullable reading not preserved')
        await mount({ kind, mode: kind === 'kana' ? 'LISTEN' : 'LISTEN_WORD' })
        await start(); await reply(makeBatch(kind, 5, override))
        check(fixture.textContent.includes('Câu 1/5') && !fixture.querySelector('[role="alert"]'), 'Projected audio question did not render')
      }
    }],
    ['QC09 Vocabulary listening uses R2 only; errors retry without fallback and navigation pauses audio', async () => {
      await mount({ kind: 'vocabulary', mode: 'LISTEN_WORD' })
      await start()
      await reply(makeBatch('vocabulary', 5, { prompt: null, audio_glyph: '学校', audio_reading: 'がっこう',
        audio_key: 'word-05b66-06821.mp3' }))
      const audio = fixture.querySelector('audio')
      check(audio?.src === 'https://media.example.test/word-05b66-06821.mp3', 'Quiz did not resolve the database key against its media base URL')
      let pauses = 0
      audio.pause = () => { pauses += 1 }
      await step(() => audio.dispatchEvent(new Event('error')))
      check(!fixture.querySelector('audio') && fixture.querySelector('[role="alert"]')?.textContent.includes('Không tải được'), 'Failed R2 silently fell back')
      check(pauses > 0, 'Failed player did not stop')
      await step(() => button('Thử lại âm thanh').click())
      const retried = fixture.querySelector('audio')
      check(retried?.src === audio.src, 'Retry changed the audio source')
      retried.pause = () => { pauses += 1 }
      await step(() => button('a').click())
      await reply({ passed: true, correct_index: 0, xp_awarded: 0 })
      const beforeNext = pauses
      await step(() => button('Câu tiếp theo').click())
      check(pauses > beforeNext && fixture.textContent.includes('Câu 2/5'), 'Next question did not stop the previous audio')
      await mount({ kind: 'vocabulary', mode: 'LISTEN_WORD' })
      await start()
      await reply(makeBatch('vocabulary', 5, { prompt: null, audio_glyph: '学校', audio_key: null }))
      check(!fixture.querySelector('audio') && fixture.textContent.includes('chưa có âm thanh'), 'Missing key used a bundled file or device voice')
      await mount({ kind: 'kana', mode: 'LISTEN' })
      await start()
      await reply(makeBatch('kana', 5, { prompt: null, audio_glyph: 'あ' }))
      check(fixture.querySelector('audio')?.src.includes('/src/features/practice/assets/audio/kana-'), 'Kana stopped using frontend MP3')
    }],
  ]
  let failures = 0
  try {
    for (const [name, run] of cases) {
      const row = document.createElement('li')
      try { await run(); row.textContent = 'PASS — ' + name }
      catch (error) { failures += 1; row.textContent = 'FAIL — ' + name + ': ' + error.message }
      results.append(row)
    }
    await mount()
    let starts = 0
    const pendingFetch = globalThis.fetch
    globalThis.fetch = (url, options) => {
      const response = pendingFetch(url, options)
      requests.at(-1).resolve(Response.json(url.endsWith('/answer')
        ? { passed: true, correct_index: 3, xp_awarded: 0 } : starts++ === 0 ? { questions: [] } : makeBatch('kana')))
      return response
    }
    globalThis.IS_REACT_ACT_ENVIRONMENT = false
    summary.textContent = `${cases.length - failures}/${cases.length} component tests PASS; ${failures} FAIL. Fixtures only, not authenticated Backend E2E.`
    summary.dataset.failures = String(failures)
  } catch (error) {
    summary.textContent = 'Harness error: ' + error.message
    globalThis.fetch = originalFetch
  }
}
