import assert from 'node:assert/strict'
import { test } from 'node:test'
import { writingDraftKey, readWritingDraft, writeWritingDraft } from '../src/features/practice/model/writingDraft.js'
import { writingInput } from '../src/features/practice/model/mouseWriting.js'

const reference = { item_id: '42', reference_version: 'r1', grader_version: 'g1',
  strokes: [{ points: [[.1, .5], [.8, .5]] }, { points: [[.1, .8], [.8, .8]] }] }
const events = [{ type: 'STROKE', points: [[.1, .5], [.8, .5]] }]
const draft = { item_id: '42', reference_version: 'r1', grader_version: 'g1', activity: 'RECALL', grid: 'PLAIN', events, submission: null }

function storage(t) {
  const old = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage')
  const values = new Map()
  Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, value: {
    getItem: (key) => values.get(key), setItem: (key, value) => values.set(key, value),
  } })
  t.after(() => { if (old) Object.defineProperty(globalThis, 'sessionStorage', old); else delete globalThis.sessionStorage })
  return values
}

test('writing draft restores strokes/grid/mode and exact pending request, isolated by account/item/guest', (t) => {
  storage(t)
  const key = writingDraftKey('1', '42')
  const submission = writingInput(reference, 'RECALL', events, '11111111-1111-4111-8111-111111111111')
  writeWritingDraft(key, { ...draft, submission, saved: { xp_awarded: 999 }, grade: { is_passed: true } })
  assert.deepEqual(readWritingDraft(key, reference), { activity: 'RECALL', grid: 'PLAIN', events, submission })
  for (const other of [writingDraftKey('2', '42'), writingDraftKey('1', '43'), writingDraftKey(null, '42', true)])
    assert.equal(readWritingDraft(other, reference), null)
  assert.equal(writingDraftKey(undefined, '42'), null)
  assert.equal(writingDraftKey('1', 'invalid'), null)
  writeWritingDraft(key, { ...draft, events: [], submission: null })
  assert.deepEqual(readWritingDraft(key, reference).events, [])
})

test('changed reference or grader never restores old strokes; corrupt transcripts cannot crash the writer', (t) => {
  const values = storage(t)
  const key = writingDraftKey('1', '42')
  writeWritingDraft(key, draft)
  assert.deepEqual(readWritingDraft(key, { ...reference, reference_version: 'r2' }), { outdated: true })
  assert.deepEqual(readWritingDraft(key, { ...reference, grader_version: 'g2' }), { outdated: true })
  for (const invalid of [{ ...draft, activity: 'CHALLENGE' }, { ...draft, grid: 'invalid' },
    { ...draft, events: [{ type: 'STROKE', points: [[2, .5], [.8, .5]] }] },
    { ...draft, events: [{ type: 'STROKE', points: [[.5, .5], [.5, .5]] }] },
    { ...draft, events: [...events, { type: 'STROKE', points: [[.1, .8], [.8, .8]] }, { type: 'HINT' }] },
    { ...draft, events: Array.from({ length: 257 }, () => ({ type: 'HINT' })) },
    { ...draft, submission: { ...writingInput(reference, 'RECALL', events, '11111111-1111-4111-8111-111111111111'), events: [] } }]) {
    writeWritingDraft(key, invalid)
    assert.equal(readWritingDraft(key, reference), null)
  }
  values.set(key, '{broken')
  assert.equal(readWritingDraft(key, reference), null)
})

test('writing storage failure is reported without crashing', (t) => {
  storage(t)
  Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, get() { throw new Error('Storage blocked') } })
  assert.equal(readWritingDraft('test', reference), null)
  assert.equal(writeWritingDraft('test', draft), false)
})
