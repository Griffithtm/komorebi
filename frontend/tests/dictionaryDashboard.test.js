import assert from 'node:assert/strict'
import test from 'node:test'
import { dashboardCards, dictionaryEditorHref, editorItemFromSearch, editorSelectionUrl } from '../src/features/dictionary/model/dashboard.js'
import { dictionaryDashboardPath, dictionaryMyChangesPath, dictionaryTakenDownPath } from '../src/features/dictionary/api/catalogApi.js'
import { parsePortalRoute, portalNavigation } from '../src/app/portalRoutes.js'

const href = (flow, screen) => '/content-manager/' + flow + '/' + screen

test('dashboard cards open steps two three and seven with matching filters', () => {
  const data = { levels: [{ level: 'N5', unverified_count: 3, without_topic_count: 2 }, { level: 'N4', unverified_count: 0, without_topic_count: 0 }],
    reports: [{ kind: 'KANJI', open_count: 4 }, { kind: 'WORD', open_count: 5 }] }
  const cards = dashboardCards(data, href)
  assert.equal(cards.length, 6)
  assert.deepEqual(cards.map((card) => card.count), [3, 2, 0, 0, 4, 5])
  for (const [index, level] of ['N5', 'N4'].entries()) {
    const editor = new URL(cards[index * 2].href, 'http://localhost')
    assert.equal(editor.pathname, '/content-manager/dictionary/editor')
    assert.equal(editor.searchParams.get('verified'), 'false')
    assert.equal(editor.searchParams.get('level'), level)
    const topics = new URL(cards[index * 2 + 1].href, 'http://localhost')
    assert.equal(topics.pathname, '/content-manager/dictionary/topics')
    assert.equal(topics.searchParams.get('level'), level)
    assert.equal(topics.searchParams.get('without_topic'), 'true')
  }
  for (const [index, kind] of ['KANJI', 'WORD'].entries()) {
    const reports = new URL(cards[index + 4].href, 'http://localhost')
    assert.equal(reports.pathname, '/content-manager/dictionary/reports')
    assert.equal(reports.searchParams.get('status'), 'OPEN')
    assert.equal(reports.searchParams.get('kind'), kind)
  }
})

test('recent change opens the exact editor item without losing large id precision', () => {
  const url = new URL(dictionaryEditorHref(href, '9007199254740993'), 'http://localhost')
  assert.equal(url.pathname, '/content-manager/dictionary/editor')
  assert.equal(editorItemFromSearch(url.search), '9007199254740993')
  assert.equal(editorItemFromSearch(''), null)
  assert.deepEqual([dictionaryDashboardPath, dictionaryMyChangesPath, dictionaryTakenDownPath], [
    '/api/v1/dictionary/manage/dashboard', '/api/v1/dictionary/manage/changes/mine', '/api/v1/dictionary/manage/taken-down',
  ])
})

test('only Content Manager has the dashboard menu and permitted route', () => {
  assert.deepEqual(portalNavigation['content-manager'][0].items[0], { name: 'Tổng quan', flow: 'dictionary', screen: 'dashboard' })
  assert.equal(parsePortalRoute('/content-manager/dictionary/dashboard').permitted, true)
  for (const role of ['guest', 'learner', 'teacher', 'admin']) {
    assert.equal(parsePortalRoute('/' + role + '/dictionary/dashboard').permitted, false)
    assert.equal(portalNavigation[role].some((group) => group.items.some((item) => item.flow === 'dictionary' && item.screen === 'dashboard')), false)
  }
})

test('dictionary flow itself blocks dashboard for other roles', async () => {
  const { createServer } = await import('vite')
  const { createElement } = await import('react')
  const { renderToStaticMarkup } = await import('react-dom/server')
  const server = await createServer({
    server: { middlewareMode: true, hmr: false }, appType: 'custom',
    optimizeDeps: { noDiscovery: true },
  })
  try {
    const { DictionaryFlowPage } = await server.ssrLoadModule('/src/features/dictionary/pages/DictionaryFlowPage.jsx')
    for (const role of ['guest', 'learner', 'teacher', 'admin']) {
      const html = renderToStaticMarkup(createElement(DictionaryFlowPage, { role, screen: 'dashboard', href }))
      assert.match(html, /Bạn không có quyền truy cập/)
      assert.doesNotMatch(html, /Việc cần biên tập/)
    }
    const html = renderToStaticMarkup(createElement(DictionaryFlowPage, { role: 'content-manager', screen: 'dashboard', href }))
    assert.match(html, /Việc cần biên tập/)
    assert.match(html, /Thay đổi gần đây của tôi/)
  } finally { await server.close() }
})

test('searching clears an old selected item and selecting a new row survives reload', () => {
  const original = 'http://localhost/content-manager/dictionary/editor?item_id=7&verified=false&level=N4'
  const searched = editorSelectionUrl(original, null)
  assert.equal(editorItemFromSearch(searched.search), null)
  assert.equal(searched.searchParams.get('verified'), 'false')
  const selected = editorSelectionUrl(original, '9007199254740993')
  assert.equal(editorItemFromSearch(selected.search), '9007199254740993')
  assert.equal(selected.searchParams.get('level'), 'N4')
})
