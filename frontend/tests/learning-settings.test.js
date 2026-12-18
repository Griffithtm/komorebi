import assert from 'node:assert/strict'
import { test, before, after } from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

let server, readLearningSettings, LearningText, AudioCue
before(async () => {
  server = await createServer({
    server: { middlewareMode: true, hmr: false }, appType: 'custom',
    optimizeDeps: { noDiscovery: true },
  })
  ;({ readLearningSettings } = await server.ssrLoadModule('/src/features/practice/api/learningSettingsApi.js'))
  ;({ LearningText } = await server.ssrLoadModule('/src/features/practice/components/LearningText.jsx'))
  ;({ AudioCue } = await server.ssrLoadModule('/src/features/practice/components/AudioCue.jsx'))
})
after(async () => { await server?.close() })

const settings = { show_furigana: false, show_han_viet: false, show_stroke_hint: false,
  sound_enabled: false, writing_grid: 'PLAIN' }
const render = (component, props) => renderToStaticMarkup(createElement(component, props))

test('FR-107: đọc cài đặt qua account/me, giữ false và không ghi tài khoản', async (t) => {
  const controller = new AbortController()
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, '/api/v1/account/me')
    assert.equal(options.method, undefined)
    assert.equal(options.body, undefined)
    assert.equal(options.signal, controller.signal)
    return Response.json({ ...settings, user_id: '9007199254740993', current_level: 'N5' })
  })
  assert.deepEqual(await readLearningSettings(controller.signal), { ...settings, user_id: '9007199254740993', current_level: 'N5' })
})

test('FR-107: cài đặt thiếu/sai kiểu không bị đổi thành mặc định của learner', async (t) => {
  let payload
  t.mock.method(globalThis, 'fetch', async () => Response.json(payload))
  for (const value of [null, {}, { ...settings, current_level: 'N4', sound_enabled: 'false' },
    { ...settings, current_level: null, show_furigana: null }, { ...settings, current_level: 'N5', writing_grid: 'UNKNOWN' },
    { ...settings }, { ...settings, current_level: 'N3' }, { ...settings, current_level: false }]) {
    payload = value
    await assert.rejects(readLearningSettings(), /cài đặt học không hợp lệ/)
  }
})

test('FR-107: lỗi phiên/dịch vụ và hủy request vẫn được giữ', async (t) => {
  for (const status of [401, 403, 503]) {
    t.mock.method(globalThis, 'fetch', async () => Response.json({
      error_code: 'TEST_ERROR', message: 'Test only', request_id: 'test-settings',
    }, { status }))
    await assert.rejects(readLearningSettings(), (error) =>
      error.status === status && error.request_id === 'test-settings')
  }
  const controller = new AbortController()
  controller.abort()
  t.mock.method(globalThis, 'fetch', async () => { throw controller.signal.reason })
  await assert.rejects(readLearningSettings(controller.signal), { name: 'AbortError' })
})

test('FR-107: tắt furigana bỏ phần đọc, giữ nguyên chữ và ngôn ngữ Nhật', () => {
  const text = '{日本|にほん}で{学|まな}ぶ。'
  assert.match(render(LearningText, { text }), /<ruby>日本<rt>にほん<\/rt><\/ruby>/)
  const hidden = render(LearningText, { text, showFurigana: false })
  assert.equal(hidden, '<span lang="ja">日本で学ぶ。</span>')
  assert.doesNotMatch(hidden, /にほん|まな|ruby|[{}]/)
})

test('User feedback: explicit audio remains available for legacy disabled sound', () => {
  for (const glyph of ['あ', 'file-not-available']) {
    const html = render(AudioCue, { item: { kind: 'kana', glyph }, enabled: false })
    assert.match(html, /<audio|<button/)
    assert.doesNotMatch(html, /Âm thanh đang tắt/)
  }
  assert.match(render(AudioCue, { item: { kind: 'kana', glyph: 'あ' }, enabled: true }), /<audio/)
})

test('FR-405: previously missing vocabulary uses bundled audio without a device voice', () => {
  for (const glyph of ['日本語', '毎日', '会議', '新聞']) {
    const html = render(AudioCue, { item: { kind: 'word', glyph }, enabled: true })
    assert.match(html, /<audio/)
    assert.match(html, /\.mp3/)
    assert.doesNotMatch(html, /<button/)
  }
})

test('pronunciation prefers the API media URL over a bundled MP3, and keeps bundled audio when the key is absent', () => {
  const props = { item: { kind: 'word', glyph: '人', speechText: 'ひと' } }
  const primary = render(AudioCue, { ...props, audioUrl: 'https://media.example.test/words/hito.mp3' })
  assert.match(primary, /src="https:\/\/media\.example\.test\/words\/hito\.mp3"/)
  assert.doesNotMatch(primary, /src="[^"]*word-04eba/)
  const backup = render(AudioCue, { ...props, audioUrl: null })
  assert.match(backup, /src="[^"]*word-04eba[^\"]*\.mp3/)
})

test('BF-02 R2: cloud-only vocabulary never uses bundled audio or a device voice when the URL is absent', () => {
  const props = { remoteOnly: true, item: { kind: 'word', glyph: '人', speechText: 'ひと' } }
  const missing = render(AudioCue, props)
  assert.match(missing, /chưa có âm thanh/)
  assert.doesNotMatch(missing, /<audio|<button|word-04eba|giọng Nhật/)
  const ready = render(AudioCue, { ...props, audioUrl: 'https://media.example.test/word-04eba.mp3' })
  assert.match(ready, /src="https:\/\/media\.example\.test\/word-04eba\.mp3"/)
  assert.doesNotMatch(ready, /<button/)
})
