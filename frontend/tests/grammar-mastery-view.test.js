import assert from 'node:assert/strict'
import { test, before, after } from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

let server, GrammarMastery
before(async () => {
  server = await createServer({
    server: { middlewareMode: true, hmr: false }, appType: 'custom',
    optimizeDeps: { noDiscovery: true },
  })
  ;({ GrammarMastery } = await server.ssrLoadModule('/src/features/practice/components/GrammarMastery.jsx'))
})
after(async () => { await server?.close() })
const render = (mastery) => renderToStaticMarkup(createElement(GrammarMastery, {
  mastery: { retry() {}, ...mastery }, href: () => '/guest/account/login',
}))

test('FR-503: mức 0 chưa có hạn không bị trình bày là lỗi', () => {
  const html = render({ data: { mastery_level: 0, due_on: null } })
  assert.ok(html.includes('Mức thuộc 0/5'))
  assert.match(html, /Chưa có hạn ôn/)
  assert.match(html, /aria-live="polite"/)
})
test('FR-404: hiển thị mức và ngày API trả về bằng time có datetime', () => {
  const html = render({ data: { mastery_level: 4, due_on: '2026-12-23' } })
  assert.ok(html.includes('Mức thuộc 4/5'))
  assert.match(html, /dateTime="2026-12-23"|datetime="2026-12-23"/)
  assert.ok(html.includes('23/12/2026'))
})
test('lỗi dịch vụ không biến thành mức 0; cho phép thử lại', () => {
  const html = render({ error: { status: 503, message: 'Tạm ngừng' } })
  assert.match(html, /Thử lại tiến độ/)
  assert.doesNotMatch(html, /Mức thuộc 0/)
})
test('401 có đăng nhập, 403 không đề nghị retry quyền', () => {
  assert.ok(render({ error: { status: 401 } }).includes('href="/guest/account/login"'))
  assert.doesNotMatch(render({ error: { status: 403 } }), /Thử lại tiến độ/)
})
test('đang tải hiển thị busy và không dựng kết quả', () => {
  const html = render({ loading: true })
  assert.match(html, /aria-busy="true"/)
  assert.match(html, /Đang tải mức thuộc/)
  assert.doesNotMatch(html, /Mức thuộc 0/)
})

test('FR-404: 404 không giả làm mức 0 hoặc đề nghị thử lại vô hạn', () => {
  const html = render({ error: { status: 404, message: 'Không có mục học' } })
  assert.match(html, /chưa có tiến độ khả dụng/)
  assert.doesNotMatch(html, /Mức thuộc 0|Thử lại tiến độ/)
})
