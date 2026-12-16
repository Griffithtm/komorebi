import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'
import { resolveStudyLevel } from '../src/features/practice/model/studyLevel.js'
import { resolveQuizSettings } from '../src/features/practice/model/quizSettings.js'

let server, pages, readLearningSettings
before(async () => {
  server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom',
    optimizeDeps: { noDiscovery: true } })
  pages = await Promise.all([
    ['KanaQuizPage', 'KanaQuizPage'], ['PublishedGrammarPage', 'PublishedGrammarPage'], ['PronunciationPage', 'PronunciationPage'],
  ].map(async ([file, name]) => (await server.ssrLoadModule('/src/features/practice/pages/' + file + '.jsx'))[name]))
  ;({ readLearningSettings } = await server.ssrLoadModule('/src/features/practice/api/learningSettingsApi.js'))
})
after(async () => { await server?.close() })

test('BF-02: valid URL level wins; profile is the default; INTRO/null use N5', () => {
  for (const profile of ['N5', 'N4', 'INTRO', null]) {
    for (const requested of ['N5', 'N4', '', null, 'N3']) {
      const expected = ['N5', 'N4'].includes(requested) ? requested : profile === 'N4' ? 'N4' : 'N5'
      assert.equal(resolveStudyLevel(requested, profile), expected)
      assert.equal(resolveQuizSettings('?type=vocabulary&level=' + (requested ?? ''), profile).level, expected)
    }
  }
})

test('BF-02: all three forms select the resolved level and still offer both levels', (t) => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'location')
  Object.defineProperty(globalThis, 'location', { configurable: true, writable: true, value: { search: '' } })
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'location', previous)
    else Reflect.deleteProperty(globalThis, 'location')
  })
  for (const [search, profile, expected] of [
    ['', 'N4', 'N4'], ['', 'N5', 'N5'], ['', 'INTRO', 'N5'], ['', null, 'N5'],
    ['?level=N5', 'N4', 'N5'], ['?level=N4', 'N5', 'N4'], ['?level=N3', 'N4', 'N4'],
  ]) {
    globalThis.location = { search: '?type=vocabulary' + (search ? '&' + search.slice(1) : '') }
    for (const Page of pages) {
      const html = renderToStaticMarkup(createElement(Page, {
        href: (flow, screen) => '/learner/' + flow + '/' + screen, settings: { current_level: profile },
      }))
      const selected = /<select\b[^>]*>([^]*?)<\/select>/g
      const options = [...html.matchAll(selected)].map((match) => match[1])
        .find((value) => value.includes('>N5</option>') && value.includes('>N4</option>'))
      assert.ok(options, Page.name + ' must offer both N5 and N4')
      assert.match(options, new RegExp('<option\\b[^>]*selected=""[^>]*>' + expected + '</option>'))
    }
  }
})

test('BF-02: account settings preserve all supported profile levels without writing account data', async (t) => {
  let currentLevel
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, '/api/v1/account/me')
    assert.equal(options.method, undefined)
    assert.equal(options.body, undefined)
    return Response.json({ user_id: '42', current_level: currentLevel, writing_grid: 'CROSS',
      show_furigana: true, show_han_viet: true, show_stroke_hint: true, sound_enabled: true })
  })
  for (currentLevel of ['N5', 'N4', 'INTRO', null]) {
    assert.equal((await readLearningSettings()).current_level, currentLevel)
  }
})
