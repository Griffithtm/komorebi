import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { isWritingMouse, writingInput, writingPoint, writingRequestPoints, finishWritingPoints } from '../src/features/practice/model/mouseWriting.js'
import { gradeAttempt, acceptsStroke } from '../src/features/practice/model/writingGrader.js'
import { readWritingReference, saveWritingAttempt } from '../src/features/practice/api/writingApi.js'

test('stationary pointer up at the point limit remains an ignored tap without resampling failure', () => {
  assert.deepEqual(finishWritingPoints(Array.from({ length: 256 }, () => [.5, .5]), [.5, .5]), [[.5, .5], [.5, .5]])
})

test('raw collector trace becomes bounded request without altering source or losing endpoints', () => {
  for (const count of [2, 256, 257, 273, 1024]) {
    const raw = Array.from({ length: count }, (_, i) => [i / (count - 1), .5])
    const before = JSON.stringify(raw), result = writingRequestPoints(raw)
    assert.ok(result.length >= 2 && result.length <= 256)
    assert.deepEqual(result[0], raw[0])
    assert.deepEqual(result.at(-1), raw.at(-1))
    assert.equal(JSON.stringify(raw), before)
    assert.equal(gradeAttempt([[[0, .5], [1, .5]]], [{ type: 'STROKE', points: result }]).is_passed, true)
  }
})

test('all bundled KanjiVG strokes preserve canonical travel and reject reverse and tiny paths', () => {
  const resources = JSON.parse(readFileSync(new URL('../../backend/src/Komorebi.Infrastructure/Practice/writing-references.json', import.meta.url)))
  assert.equal(Object.keys(resources).length, 212)
  for (const [key, strokes] of Object.entries(resources)) {
    assert.equal(gradeAttempt(strokes, strokes.map((points) => ({ type: 'STROKE', points }))).is_passed, true, key)
    for (const stroke of strokes) {
      assert.equal(acceptsStroke(stroke, stroke), true, key)
      assert.equal(acceptsStroke(stroke, stroke.toReversed()), false, key)
      const anchor = stroke[0]
      assert.equal(acceptsStroke(stroke, stroke.map((p) => p.map((v, k) => anchor[k] + (v - anchor[k]) * .05))), false, key)
    }
  }
})

test('only primary left mouse starts writing; coordinates use the whole board', () => {
  const mouse = { pointerType: 'mouse', isPrimary: true, button: 0 }
  assert.equal(isWritingMouse(mouse), true)
  for (const change of [{ pointerType: 'pen' }, { pointerType: 'touch' }, { button: 2 }, { isPrimary: false }])
    assert.equal(isWritingMouse({ ...mouse, ...change }), false)
  const rect = { left: 20, top: 40, width: 400, height: 400 }
  assert.deepEqual(writingPoint({ clientX: 120, clientY: 340 }, rect), [.25, .75])
  assert.deepEqual(writingPoint({ clientX: -5, clientY: 600 }, rect), [0, 1])
})

test('submission contains only contract fields and no client score or learner ID', () => {
  const events = [{ type: 'STROKE', points: [[.1, .1], [.8, .1]] }]
  const reference = { item_id: '42', reference_version: 'ref', grader_version: 'grader' }
  const first = writingInput(reference, 'RECALL', events, '93fca26e-38d0-4cec-972a-c4d9fbf3c3c')
  assert.deepEqual(first, { client_attempt_id: '93fca26e-38d0-4cec-972a-c4d9fbf3c3c', item_id: '42', activity: 'RECALL',
    reference_version: 'ref', grader_version: 'grader', events })
})

test('shared parity fixture exercises canonical Kana and Kanji and BR-14 in the production JS grader', () => {
  const resources = JSON.parse(readFileSync(new URL('../../backend/src/Komorebi.Infrastructure/Practice/writing-references.json', import.meta.url)))
  const fixtures = JSON.parse(readFileSync(new URL('./fixtures/writing-parity.json', import.meta.url)))
  assert.ok(fixtures.length >= 180)
  for (const row of fixtures) assert.deepEqual(gradeAttempt(resources[row.key], row.events, row.activity), row.expected, row.key + row.name)
})

test('API boundary rejects malformed references and never treats an invalid result as saved', async () => {
  const original = globalThis.fetch
  const input = { item_id: '42', client_attempt_id: '93fca26e-38d0-4cec-972a-c4d9fbf3c3c', activity: 'RECALL' }
  const reference = { item_id: '42', item_type: 'KANJI', glyph: '一', reference_version: 'ref', grader_version: 'grader',
    strokes: [{ index: 0, points: Array.from({ length: 32 }, (_, i) => [i / 31, .5]) }] }
  try {
    globalThis.fetch = async () => Response.json(reference)
    assert.equal((await readWritingReference('42')).glyph, '一')
    globalThis.fetch = async () => Response.json({ ...reference, strokes: [{ index: 0, points: [[2, .5], [3, .5]] }] })
    await assert.rejects(() => readWritingReference('42'), /không hợp lệ/)
    const result = { practice_attempt_id: '81', client_attempt_id: input.client_attempt_id, item_id: '42', activity: 'RECALL',
      is_passed: true, stroke_error_count: 0, used_hint: false, xp_awarded: 10, practiced_at: '2026-12-15T03:00:00Z' }
    for (const change of [{ practice_attempt_id: 81 }, { item_id: '99' }, { is_passed: null }, { xp_awarded: 999 }, { practiced_at: 'invalid' }]) {
      globalThis.fetch = async () => Response.json({ ...result, ...change })
      await assert.rejects(() => saveWritingAttempt(input), /Chưa xác nhận/)
    }
    globalThis.fetch = async () => Response.json(result, { status: 201 })
    assert.deepEqual(await saveWritingAttempt(input), result)
  } finally { globalThis.fetch = original }
})
