import assert from 'node:assert/strict'
import { test, before, after } from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

let server, KanaQuizPage, PublicKanaPage
before(async () => {
  server = await createServer({
    server: { middlewareMode: true, hmr: false }, appType: 'custom',
    optimizeDeps: { noDiscovery: true },
  })
  ;({ KanaQuizPage } = await server.ssrLoadModule('/src/features/practice/pages/KanaQuizPage.jsx'))
  ;({ PublicKanaPage } = await server.ssrLoadModule('/src/features/practice/pages/PublicKanaPage.jsx'))
})

test('FR-401: Kana table link opens the full Kana quiz instead of the default vocabulary quiz', () => {
  const previous = globalThis.location
  const href = (flow, screen) => '/learner/' + flow + '/' + screen
  globalThis.location = { search: '' }
  try {
    const table = renderToStaticMarkup(createElement(PublicKanaPage, { role: 'learner', href }))
    const destination = /href="([^"]+)">Quiz Kana<\/a>/.exec(table)?.[1]?.replaceAll('&amp;', '&')
    assert.ok(destination)
    const url = new URL(destination, 'http://localhost')
    assert.equal(url.pathname, '/learner/practice/quiz')
    assert.equal(url.searchParams.get('type'), 'kana')
    assert.equal(url.searchParams.get('script'), 'HIRAGANA')
    for (const script of ['HIRAGANA', 'KATAKANA']) {
      globalThis.location = { search: '?type=kana&script=' + script }
      const quiz = renderToStaticMarkup(createElement(KanaQuizPage, { href }))
      assert.match(quiz, /Xem Kana, chọn romaji/)
      assert.match(quiz, /Nghe, chọn Kana/)
      const counts = [...quiz.matchAll(/<input\b[^>]*>/g)].map(([tag]) => tag)
        .filter((tag) => tag.includes('name="count"')).map((tag) => /value="([^"]+)"/.exec(tag)?.[1])
      assert.deepEqual(counts, ['5', '10', '20'])
      assert.doesNotMatch(quiz, /Cấp JLPT/)
    }
  } finally {
    if (previous === undefined) delete globalThis.location
    else globalThis.location = previous
  }
})
after(async () => { await server?.close() })

test('sidebar Quiz separates Kana, Kanji and vocabulary; Kana link opens its own quiz', () => {
  const previous = globalThis.location
  globalThis.location = { search: '' }
  try {
    const html = renderToStaticMarkup(createElement(KanaQuizPage, {
      href: (flow, screen) => '/learner/' + flow + '/' + screen,
    }))
    assert.match(html, /Cấp JLPT/)
    assert.match(html, /Xem kanji, chọn nghĩa/)
    assert.match(html, /href="\/learner\/practice\/quiz\?type=kana">Mở quiz Kana/)
    assert.doesNotMatch(html, /Mở quiz kanji và từ vựng/)
    const game = renderToStaticMarkup(createElement(KanaQuizPage, {
      game: true, href: (flow, screen) => '/learner/' + flow + '/' + screen,
    }))
    assert.match(game, /Bảng chữ/)
    assert.match(game, /Mở quiz kanji và từ vựng/)
  } finally {
    if (previous === undefined) delete globalThis.location
    else globalThis.location = previous
  }
})
