import assert from 'node:assert/strict'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { readItemMastery, readStudyPage } from '../src/features/practice/api/studyApi.js'

// Browser lifecycle tests use the installed React/Vite, with fixtures confined to this test page.
// Run: A03_BROWSER_TEST=1 node tests/kana-mastery.test.js, then open the printed local URL.
if (process.env.A03_BROWSER_TEST === '1') {
  const { createServer } = await import('vite')
  const server = await createServer({
    configFile: false,
    root: fileURLToPath(new URL('../', import.meta.url)),
    oxc: { jsx: { runtime: 'automatic' } },
    server: { host: '127.0.0.1', port: 5174, strictPort: true },
    plugins: [{
      name: 'a03-component-test',
      resolveId(id) { if (id === '/__a03_test.js') return '\0a03-test' },
      load(id) {
        if (id !== '\0a03-test') return
        return `import * as React from 'react';
          import { createRoot } from 'react-dom/client';
          import { usePublicKana } from '/src/features/practice/model/usePublicKana.js';
          import { PublicKanaPage } from '/src/features/practice/pages/PublicKanaPage.jsx';
          import '/src/styles/tokens.css';
          import '/src/styles/globals.css';
          (${browserTests.toString()})(React, createRoot, usePublicKana, PublicKanaPage);`
      },
      configureServer(vite) {
        vite.middlewares.use('/__a03_tests', async (_request, response) => {
          response.setHeader('Content-Type', 'text/html; charset=utf-8')
          response.end(await vite.transformIndexHtml('/__a03_tests',
            '<!doctype html><html lang="vi"><meta charset="utf-8"><title>A03 component tests — fixtures only</title>' +
            '<h1>A03 component tests — fixtures only</h1><p>Không kết nối Backend hoặc Database.</p>' +
            '<ol id="results"></ol><p id="summary" role="status">Đang chạy…</p><main id="fixture"></main>' +
            '<script type="module" src="/__a03_test.js"></script></html>'))
        })
      },
    }],
  })
  await server.listen()
  console.info('A03 fixture-only component tests: http://127.0.0.1:5174/__a03_tests')
  process.once('SIGINT', async () => { await server.close(); process.exit(0) })
} else {
  test('A03 K03/K04: accepts levels 0–5, nullable/date, string ID and read-only request', async (t) => {
    const controller = new AbortController()
    const id = '9007199254740993'
    let payload
    t.mock.method(globalThis, 'fetch', async (url, options) => {
      assert.equal(url, '/api/v1/study/items/' + id + '/mastery')
      assert.equal(options.signal, controller.signal)
      assert.equal(options.method, undefined)
      assert.equal(options.body, undefined)
      assert.equal(options.headers.has('X-Komorebi-Request'), false)
      return Response.json(payload)
    })
    for (let level = 0; level <= 5; level += 1) {
      for (const due of [null, '2024-02-29', '2026-12-14', '0000-01-01', '9999-12-31']) {
        payload = { mastery_level: level, due_on: due, extra: 'allowed by contract' }
        assert.deepEqual(await readItemMastery(id, controller.signal), payload)
      }
    }
  })

  test('A03 K05: rejects missing/type/range/format/calendar-invalid payloads without defaulting to 0', async (t) => {
    let payload
    t.mock.method(globalThis, 'fetch', async () => Response.json(payload))
    const invalid = [null, [], {}, { mastery_level: 0 }, { due_on: null },
      ...[-1, 6, 0.5, '0', null, true].map((mastery_level) => ({ mastery_level, due_on: null })),
      ...['', 0, false, {}, [], '2026-2-01', '2026-02-30', '2025-02-29', '1900-02-29',
        '2026-00-01', '2026-13-01', '2026-01-00', '2026-04-31', '2026-12-14T00:00:00Z',
        ' 2026-12-14', '2026-12-14\n'].map((due_on) => ({ mastery_level: 1, due_on }))]
    for (payload of invalid) {
      await assert.rejects(readItemMastery('1'), { message: 'Máy chủ trả mức thuộc không hợp lệ.' })
    }
  })

  test('A03 AC01: rejects IDs outside the existing OpenAPI pattern before HTTP', async (t) => {
    const request = t.mock.method(globalThis, 'fetch', async () => Response.json({}))
    for (const id of [null, undefined, 1, '', '0', '-1', '01', '1.5', '1/other', '1\n']) {
      await assert.rejects(readItemMastery(id), TypeError)
    }
    assert.equal(request.mock.callCount(), 0)
  })

  for (const status of [400, 401, 403, 404, 503]) {
    test('A03 K06–K09: preserves HTTP ' + status + ' and existing error envelope', async (t) => {
      const error = { error_code: 'TEST_ERROR', message: 'Lỗi kiểm thử.', request_id: 'a03-fixture' }
      t.mock.method(globalThis, 'fetch', async () => Response.json(error, { status }))
      await assert.rejects(readItemMastery('1'), { ...error, status })
    })
  }

  test('A03 AC04: network and malformed JSON remain errors', async (t) => {
    const request = t.mock.method(globalThis, 'fetch', async () => { throw new TypeError('offline') })
    await assert.rejects(readItemMastery('1'), { status: null, message: 'Không thể kết nối đến máy chủ.' })
    request.mock.mockImplementation(async () => new Response('{', { headers: { 'Content-Type': 'application/json' } }))
    await assert.rejects(readItemMastery('1'), { status: 200, message: 'Máy chủ trả dữ liệu không hợp lệ.' })
  })

  test('A03 K11: preserves cancellation rather than converting it to mastery level 0', async (t) => {
    const signal = AbortSignal.abort(new DOMException('Cancelled', 'AbortError'))
    t.mock.method(globalThis, 'fetch', async (_url, options) => {
      assert.equal(options.signal, signal)
      throw signal.reason
    })
    await assert.rejects(readItemMastery('1', signal), (error) => error === signal.reason)
  })

  test('progress/review keep their paths and accept declared response shapes', async (t) => {
    const calls = []
    const progress = { today: '2026-12-15', daily_goal: 5, passed_today: 0, due_count: 0,
      total_xp: 0, learner_level: 1, current_streak: 0, best_streak: 0, scopes: [] }
    const review = { items: [], next_cursor: null }
    t.mock.method(globalThis, 'fetch', async (url) => { calls.push(url); return Response.json(url.endsWith('progress') ? progress : review) })
    assert.deepEqual(await readStudyPage('progress'), progress)
    assert.deepEqual(await readStudyPage('review'), review)
    assert.deepEqual(calls, ['/api/v1/study/progress', '/api/v1/study/review'])
  })
}

async function browserTests(React, createRoot, usePublicKana, PublicKanaPage) {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  const fixture = document.getElementById('fixture')
  const results = document.getElementById('results')
  const summary = document.getElementById('summary')
  const items = [
    { id: '1', glyph: 'あ', romaji: 'a', row_no: 1, col_no: 1, script: 'HIRAGANA', group: 'BASIC', stroke_svg_key: null, audio_key: null },
    { id: '2', glyph: 'い', romaji: 'i', row_no: 1, col_no: 2, script: 'HIRAGANA', group: 'BASIC', stroke_svg_key: null, audio_key: null },
  ]
  let root, model, requests, renders
  const originalFetch = globalThis.fetch
  const check = (condition, message) => { if (!condition) throw new Error(message) }
  const masteryRequests = () => requests.filter(({ url }) => url.endsWith('/mastery'))
  const catalogRequests = () => requests.filter(({ url }) => url.startsWith('/api/v1/kana?'))
  const errorBody = { error_code: 'TEST_ERROR', message: 'Lỗi fixture A03.', request_id: 'a03-fixture' }
  const step = async (action) => { await React.act(async () => { action() }) }
  async function reply(request, body, status = 200) {
    check(Boolean(request), 'Expected HTTP request')
    await step(() => request.resolve(Response.json(body, { status })))
  }
  async function cleanup() {
    if (root) await step(() => root.unmount())
    root = null
  }
  async function mount(guest = false, catalog = items, page = false) {
    await cleanup()
    requests = []
    renders = 0
    globalThis.fetch = (url, options) => new Promise((resolve, reject) => {
      check(url.startsWith('/api/v1/'), 'Test must not contact an external API')
      check(!options.method && !options.body, 'Mastery/catalog must remain read-only')
      requests.push({ url, signal: options.signal, resolve, reject })
    })
    function Probe() {
      model = usePublicKana(guest)
      renders += 1
      return React.createElement('output', null, JSON.stringify({ item: model.item?.id, mastery: model.mastery }))
    }
    root = createRoot(fixture)
    await step(() => root.render(page
      ? React.createElement(PublicKanaPage, { role: guest ? 'guest' : 'learner', href: (flow, screen, role = 'learner') => '/' + role + '/' + flow + '/' + screen })
      : React.createElement(Probe)))
    await reply(catalogRequests()[0], { items: catalog })
  }
  const cases = [
    ['K01 Guest: zero own-mastery requests', async () => {
      await mount(true)
      check(masteryRequests().length === 0 && !model.mastery.loading, 'Guest requested mastery')
    }],
    ['K02 COMBO: zero own-mastery requests', async () => {
      await mount(false, [])
      await step(() => model.changeGroup('COMBO'))
      await reply(catalogRequests()[1], { items: [{ ...items[0], glyph: 'きゃ', group: 'COMBO' }] })
      check(masteryRequests().length === 0 && !model.mastery.loading, 'COMBO requested mastery')
    }],
    ['K03 Loading → success level 0/null', async () => {
      await mount()
      check(model.mastery.loading && !model.mastery.data && !model.mastery.error, 'Loading not distinct')
      await reply(masteryRequests()[0], { mastery_level: 0, due_on: null })
      check(!model.mastery.loading && model.mastery.data.mastery_level === 0, 'Level 0 lost')
    }],
    ['K04 Levels 1–5/date', async () => {
      await mount()
      for (let level = 1; level <= 5; level += 1) {
        if (level > 1) await step(() => model.mastery.retry())
        await reply(masteryRequests().at(-1), { mastery_level: level, due_on: '2026-12-15' })
        check(model.mastery.data.mastery_level === level, 'Incorrect success level')
      }
    }],
    ['K05 Malformed response is error, not level 0', async () => {
      await mount()
      await reply(masteryRequests()[0], { mastery_level: '0', due_on: null })
      check(model.mastery.error && !model.mastery.data && !model.mastery.loading, 'Malformed response hidden')
    }],
    ...[401, 403, 404, 503].map((status, index) => ['K0' + (index + 6) + ' HTTP ' + status, async () => {
      await mount()
      await reply(masteryRequests()[0], errorBody, status)
      check(model.mastery.error?.status === status && !model.mastery.data, 'HTTP status lost')
      if (status === 503) {
        await step(() => model.mastery.retry())
        check(model.mastery.loading && !model.mastery.error, 'Retry did not clear old error')
        await reply(masteryRequests()[1], { mastery_level: 2, due_on: '2026-12-15' })
        check(model.mastery.data.mastery_level === 2 && catalogRequests().length === 1, 'Retry reloaded catalog or lost success')
      }
    }]),
    ['K10 Rapid A→B: late success/error cannot replace B', async () => {
      for (const status of [200, 503]) {
        await mount()
        const old = masteryRequests()[0]
        await step(() => model.select('2'))
        check(old.signal.aborted && model.mastery.loading && !model.mastery.data, 'Old request/state survived switch')
        await reply(masteryRequests()[1], { mastery_level: 2, due_on: '2026-12-15' })
        await reply(old, status === 200 ? { mastery_level: 5, due_on: null } : errorBody, status)
        check(model.item.id === '2' && model.mastery.data.mastery_level === 2 && !model.mastery.error, 'Stale result overwrote B')
      }
      await mount()
      await reply(masteryRequests()[0], { mastery_level: 1, due_on: null })
      await step(() => model.select('2'))
      const oldB = masteryRequests()[1]
      await step(() => model.select('1'))
      check(model.mastery.loading && !model.mastery.data && !model.mastery.error, 'A→B→A reused old A state during a new request')
      await reply(oldB, errorBody, 503)
      check(model.mastery.loading && !model.mastery.error, 'Aborted B error survived return to A')
      await reply(masteryRequests()[2], { mastery_level: 4, due_on: null })
      check(model.mastery.data.mastery_level === 4, 'Return to A did not use its new response')
    }],
    ['K11 Unmount aborts request and ignores later response', async () => {
      await mount()
      const old = masteryRequests()[0]
      await cleanup()
      const count = renders
      check(old.signal.aborted, 'Unmount did not abort mastery')
      await reply(old, { mastery_level: 5, due_on: null })
      check(renders === count && fixture.childElementCount === 0, 'Unmounted component updated')
    }],
    ['K12 Empty catalog: zero own-mastery requests', async () => {
      await mount(false, [])
      check(!model.item && masteryRequests().length === 0 && !model.mastery.loading, 'Empty catalog requested mastery')
    }],
    ['K13 Same-item retry fetches only current mastery', async () => {
      await mount()
      const old = masteryRequests()[0]
      await step(() => model.mastery.retry())
      check(old.signal.aborted && masteryRequests().length === 2 && catalogRequests().length === 1, 'Retry isolation failed')
      check(masteryRequests()[1].url === old.url, 'Retry changed item ID')
      await reply(masteryRequests()[1], { mastery_level: 1, due_on: null })
      await reply(old, errorBody, 503)
      check(model.mastery.data.mastery_level === 1 && !model.mastery.error, 'Stale same-item error survived retry')
    }],
    ['AC01 Invalid selection does not fall back to first item', async () => {
      await mount()
      await step(() => model.select('999'))
      check(!model.item && !model.mastery.loading && masteryRequests().length === 1, 'Unknown ID fell back to item 1')
      check(masteryRequests()[0].signal.aborted, 'Unknown selection kept prior request')
    }],
    ['K14 Real page: zero badge, status/errors, retry focus and catalog selection', async () => {
      for (const status of [200, 401, 403, 404, 503, 500, 'malformed', 'network']) {
        await mount(false, items, true)
        await step(() => fixture.querySelector('button[aria-pressed="false"] span[lang="ja"]').closest('button').click())
        check(fixture.textContent.includes('Đang tải mức thuộc'), 'Missing visible loading')
        if (status === 'network') await step(() => masteryRequests()[0].reject(new TypeError('offline')))
        else await reply(masteryRequests()[0], status === 200 ? { mastery_level: 0, due_on: null } :
          status === 'malformed' ? { mastery_level: 6, due_on: null } : errorBody,
        typeof status === 'number' ? status : 200)
        const region = fixture.querySelector('section[aria-label="Mức thuộc"]')
        check(region?.querySelector('[role="status"]') && region.getAttribute('aria-busy') === 'false', 'Missing status semantics')
        if (status === 200) check(region.textContent.includes('Mức thuộc 0/5'), 'Zero badge missing')
        if (status === 401) check(region.querySelector('a')?.getAttribute('href') === '/guest/account/login', 'Missing login link')
        if (status === 403) check(region.textContent.includes('không có quyền') && !region.querySelector('button'), 'Forbidden treated as retry')
        if (status === 404) check(region.textContent.includes('không có mức thuộc khả dụng') && !region.querySelector('button'), '404 not distinct')
        if ([500, 'malformed', 'network'].includes(status)) {
          check(region.textContent.includes('Không thể tải mức thuộc') && region.querySelector('button'), 'Other error missing retry')
          check(!region.textContent.includes('Mức thuộc 0/5'), 'Other error became level 0')
        }
        if (status === 503) {
          await step(() => region.querySelector('button').click())
          check(document.activeElement === region && region.getAttribute('aria-busy') === 'true', 'Retry lost focus or loading state')
          await reply(masteryRequests()[1], { mastery_level: 0, due_on: null })
          check(document.activeElement === region && region.textContent.includes('Mức thuộc 0/5'), 'Retry completion lost stable focus')
          check(catalogRequests().length === 1, 'UI retry reloaded catalog')
        }
      }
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
    await cleanup()
    summary.textContent = `${cases.length - failures}/${cases.length} component tests PASS; ${failures} FAIL. Fixtures only, not authenticated Backend E2E.`
    summary.dataset.failures = String(failures)
    // Leave a real component ready for a separate native-keyboard check through Computer Use.
    await mount(false, items, true)
    await step(() => fixture.querySelector('button[aria-pressed="false"] span[lang="ja"]').closest('button').click())
    await reply(masteryRequests()[0], errorBody, 503)
    const pendingFetch = globalThis.fetch
    globalThis.fetch = async (url, options) => {
      const response = pendingFetch(url, options)
      requests.at(-1).resolve(Response.json(url.startsWith('/api/v1/kana?') ? { items } : { mastery_level: 0, due_on: null }))
      return response
    }
    globalThis.IS_REACT_ACT_ENVIRONMENT = false
  } catch (error) {
    summary.textContent += ' Harness error: ' + error.message
    globalThis.fetch = originalFetch
  }
}
