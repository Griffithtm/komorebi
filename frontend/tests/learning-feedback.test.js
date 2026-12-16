import assert from 'node:assert/strict'
import { test, before, after } from 'node:test'
import { createServer } from 'vite'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { vietnamDay, reviewDistance } from '../src/features/practice/model/reviewDate.js'
import { grammarDraftKey, readGrammarDraft, writeGrammarDraft } from '../src/features/practice/model/grammarDraft.js'

function stub(t, name, value) {
 const previous = Object.getOwnPropertyDescriptor(globalThis, name)
 Object.defineProperty(globalThis, name, { value, configurable: true, writable: true })
 t.after(() => { if (previous) Object.defineProperty(globalThis, name, previous); else delete globalThis[name] })
}
let server, speakSample, KanaQuizPage, PronunciationPage, toggleSettings
before(async () => {
  server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom' })
  ;({ speakSample } = await server.ssrLoadModule('/src/features/practice/model/audio.js'))
  ;({ KanaQuizPage } = await server.ssrLoadModule('/src/features/practice/pages/KanaQuizPage.jsx'))
  ;({ PronunciationPage } = await server.ssrLoadModule('/src/features/practice/pages/PronunciationPage.jsx'))
  ;({ toggleSettings } = await server.ssrLoadModule('/src/features/account/model/useLiveAccount.js'))
})
after(async () => { await server?.close() })

test('ARCH-02: review countdown crosses midnight in Vietnam, including overdue/today', () => {
  assert.equal(vietnamDay(new Date('2026-12-15T17:00:00Z')), '2026-12-16')
  assert.equal(reviewDistance('2026-12-17', '2026-12-16'), 'Còn 1 ngày')
  assert.equal(reviewDistance('2026-12-16', '2026-12-16'), 'Đến hạn hôm nay')
  assert.equal(reviewDistance('2026-12-13', '2026-12-16'), 'Quá hạn 3 ngày')
})

test('grammar drafts are isolated by account/item/version and never restore a cached score', (t) => {
  const values = new Map()
  stub(t, 'sessionStorage', { getItem: (key) => values.get(key), setItem: (key, value) => values.set(key, value) })
  const key = grammarDraftKey('12', '42', 1)
  assert.equal(grammarDraftKey(undefined, '42', 1), null)
  assert.equal(writeGrammarDraft(key, { answers: { 1: 2 }, result: { xp_awarded: 999 } }), true)
  assert.deepEqual(readGrammarDraft(key), { answers: { 1: 2 }, submission: null, submitted: false })
  assert.equal(readGrammarDraft(grammarDraftKey('13', '42', 1)), null)
  assert.equal(readGrammarDraft(grammarDraftKey('12', '42', 2)), null)
  values.set(key, '{broken')
  assert.equal(readGrammarDraft(key), null)
  values.set(key, JSON.stringify({ answers: { 1: 9 } }))
  assert.equal(readGrammarDraft(key), null)
})

test('first play waits for Japanese voiceschanged; cancellation releases its listener', async (t) => {
  const events = new EventTarget()
  let voices = [], spoken
  stub(t, 'speechSynthesis', {
    getVoices: () => voices, cancel() {},
    addEventListener: events.addEventListener.bind(events), removeEventListener: events.removeEventListener.bind(events),
    speak(utterance) { spoken = utterance; utterance.onend() },
  })
  stub(t, 'SpeechSynthesisUtterance', class { constructor(text) { this.text = text } })
  const pending = speakSample('がっこう')
  assert.equal(spoken, undefined)
  voices = [{ lang: 'ja-JP' }]
  events.dispatchEvent(new Event('voiceschanged'))
  assert.equal(await pending, true)
  assert.equal(spoken.text, 'がっこう')
  assert.equal(spoken.lang, 'ja-JP')
  voices = []
  const controller = new AbortController()
  const cancelled = speakSample('あ', { signal: controller.signal })
  controller.abort()
  assert.equal(await cancelled, false)
})

test('quiz dropdown only offers modes from its selected content; legacy false does not disable listening', (t) => {
  const href = (flow, screen) => '/learner/' + flow + '/' + screen
  for (const [search, modes] of [
    ['?type=kana&mode=LISTEN', ['READ', 'LISTEN']],
    ['?type=vocabulary&mode=KANJI_MEANING', ['KANJI_MEANING', 'WORD_READING']],
    ['?type=vocabulary&mode=WORD_MEANING', ['WORD_MEANING', 'MEANING_WORD', 'LISTEN_WORD']],
  ]) {
    stub(t, 'location', { search })
    const html = renderToStaticMarkup(createElement(KanaQuizPage, { href, settings: { sound_enabled: false } }))
    const options = /<select name="mode"[^>]*>(.*?)<\/select>/.exec(html)[1]
    assert.deepEqual([...options.matchAll(/value="([A-Z_]+)"/g)].map((match) => match[1]), modes)
    assert.doesNotMatch(html, /disabled=""|Âm thanh đang tắt/)
  }
})

test('pronunciation provides a dynamic catalogue search rather than a fixed example list', () => {
  const html = renderToStaticMarkup(createElement(PronunciationPage))
  assert.match(html, /Tìm học liệu/)
  assert.match(html, /name="q"/)
  assert.doesNotMatch(html, /おばさん|おばあさん|こんにちは/)
})

test('profile has no sound switch', () => {
  assert.ok(!toggleSettings.some(([key]) => key === 'sound_enabled'))
})
