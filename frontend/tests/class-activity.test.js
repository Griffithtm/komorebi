import assert from 'node:assert/strict'
import test from 'node:test'
import { assignmentItemHref, gradebookHref } from '../src/features/classes/model/classView.js'
import * as api from '../src/features/classes/api/classActivityApi.js'
import { reportColumns, reportKeys, reportTitles, reportValue } from '../src/features/classes/model/useClassActivity.js'

test('All read reports have Vietnamese headings and an API operation', () => {
  assert.equal(Object.keys(reportKeys).length, 21)
  for (const report of Object.keys(reportKeys)) {
    assert.ok(reportTitles[report], report)
    assert.equal(typeof api[report], 'function')
    assert.ok(reportColumns(report).every(({ label }) => Boolean(label)), report)
  }
})

test('A class with no submissions has no rate, a zero score is not missing', () => {
  assert.equal(reportValue('rate', { total: 0, submitted: 0 }), '—')
  assert.equal(reportValue('rate', { total: 3, submitted: 2 }), '67%')
  assert.equal(reportValue('score', { score: 0 }), 0)
  assert.equal(reportValue('score', { score: null }), '—')
  assert.equal(reportValue('day', { day: '2026-12-29' }), '29/12/2026')
  assert.equal(reportValue('passed', { passed: false }), 'Không')
  assert.equal(reportValue('status', { status: 'SUBMITTED' }), 'Đã nộp')
})

test('Batch changes retain string IDs and send the request marker', async (t) => {
  const id = '9007199254740993'
  const payload = { learner_ids: [id], comment: 'Tốt' }
  const seen = []
  t.mock.method(globalThis, 'fetch', async (url, { headers, method, body }) => {
    assert.equal(headers.get('X-Komorebi-Request'), '1')
    seen.push([method, url, body ? JSON.parse(body) : null])
    return Response.json({ affected: 1 })
  })
  await api.groupFeedback(id, '7', payload)
  const extension = { assignment_ids: ['7', '8'], due_at: '2026-12-17T16:00:00Z' }
  await api.extendDeadlines(id, extension)
  await api.sendReminders(id, '7')
  assert.deepEqual(seen, [
    ['PATCH', '/api/v1/classes/' + id + '/assignments/7/feedback', payload],
    ['PATCH', '/api/v1/classes/' + id + '/deadlines', extension],
    ['POST', '/api/v1/classes/' + id + '/assignments/7/reminders', null],
  ])
})

test('Personal results use the current session and propagate cancellation', async (t) => {
  const signal = new AbortController().signal
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, '/api/v1/classes/my-assignments/9/receipt')
    assert.equal(options.signal, signal)
    return Response.json({ items: [] })
  })
  assert.deepEqual(await api.submissionReceipt('9', signal), { items: [] })
})

test('Assigned characters and grammar use the selected item only for open learner work', () => {
  const href = (flow, screen) => '/' + flow + '/' + screen
  const item = { id: '190', level: 'N5' }
  const assignment = { type: 'KANA_SET', status: 'OPEN', submission_status: 'NOT_STARTED' }
  const link = (changes) => assignmentItemHref(href, { ...assignment, ...changes }, item)
  assert.equal(link({}), '/practice/writing?item_id=190')
  assert.equal(link({ type: 'KANJI_SET', submission_status: 'IN_PROGRESS' }), '/practice/writing?item_id=190')
  assert.equal(link({ type: 'GRAMMAR_SET' }), '/practice/grammar?item=190&level=N5')
  assert.equal(link({ status: 'CLOSED' }), null)
  assert.equal(link({ submission_status: 'SUBMITTED' }), null)
  assert.equal(assignmentItemHref(undefined, assignment, item), null)
})

test('Teacher links open the gradebook for the selected class and assignment without rounding IDs', () => {
  const href = (flow, screen) => '/teacher/' + flow + '/' + screen
  const url = gradebookHref(href, { class_id: '9007199254740993', id: '9007199254740995' })
  assert.equal(url, '/teacher/classes/gradebook?class=9007199254740993&assignment=9007199254740995')
})
