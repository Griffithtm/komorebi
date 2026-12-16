import assert from 'node:assert/strict'
import { test } from 'node:test'
import { quizDraftKey, readQuizDraft, writeQuizDraft } from '../src/features/practice/model/quizDraft.js'

test('quiz drafts isolate users, scopes and game; restore signed questions and choices without cached grades', (t) => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage')
  const values = new Map()
  Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, value: {
    getItem: (key) => values.get(key), setItem: (key, value) => values.set(key, value), removeItem: (key) => values.delete(key),
  } })
  t.after(() => { if (previous) Object.defineProperty(globalThis, 'sessionStorage', previous); else delete globalThis.sessionStorage })
  const key = quizDraftKey('1', 'kana', false, '?type=kana')
  const draft = { mode: 'READ', index: 1, questions: Array.from({ length: 5 }, (_, i) => ({
    token: 'ticket-' + i, prompt: 'あ', audio_glyph: null, options: ['a', 'i', 'u', 'e'],
  })), answers: [0, 1, null, null, null] }
  assert.equal(quizDraftKey(undefined, 'kana', false, ''), null)
  assert.equal(writeQuizDraft(key, { ...draft, grade: { passed: true }, score: 999, xp: 999 }), true)
  assert.deepEqual(readQuizDraft(key, 'kana'), draft)
  for (const other of [quizDraftKey('2', 'kana', false, '?type=kana'), quizDraftKey('1', 'kana', true, '?type=kana'),
    quizDraftKey('1', 'vocabulary', false, '?type=kana'), quizDraftKey('1', 'kana', false, '?type=kana&script=KATAKANA')])
    assert.equal(readQuizDraft(other, 'kana'), null)
  for (const bad of [{ ...draft, index: 7 }, { ...draft, answers: [null, 1, null, null, null] },
    { ...draft, answers: [0, 5, null, null, null] }, { ...draft, answers: [0, 1, 1, null, null] },
    { ...draft, mode: 'WORD_MEANING' }, { ...draft, questions: [{ ...draft.questions[0], options: [] }] }]) {
    writeQuizDraft(key, bad)
    assert.equal(readQuizDraft(key, 'kana'), null)
  }
  values.set(key, '{invalid')
  assert.equal(readQuizDraft(key, 'kana'), null)
  writeQuizDraft(key, null)
  assert.equal(values.has(key), false)
})

test('blocked quiz storage returns a failure without crashing', (t) => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage')
  Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, get() { throw new Error('Storage blocked') } })
  t.after(() => { if (previous) Object.defineProperty(globalThis, 'sessionStorage', previous); else delete globalThis.sessionStorage })
  assert.equal(readQuizDraft('test', 'kana'), null)
  assert.equal(writeQuizDraft('test', {}), false)
  assert.equal(writeQuizDraft('test', null), false)
})
