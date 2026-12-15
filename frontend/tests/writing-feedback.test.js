import assert from 'node:assert/strict'
import test from 'node:test'
import { writingFeedback } from '../src/features/practice/model/writingFeedback.js'
import { inspectStroke, acceptsStroke } from '../src/features/practice/model/writingGrader.js'
import { gradeAttempt } from '../src/features/practice/model/writingGrader.js'

test('v2 length policy rejects under half and over 180 percent without removing other checks', () => {
  const reference = [[.1, .4], [.5, .4]]
  for (const [ratio, lengthFailure] of [[.49, true], [.51, false], [1.79, false], [1.81, true]]) {
    const input = [[.1, .4], [.1 + .4 * ratio, .4]]
    assert.equal(inspectStroke(reference, input).failures.includes('LENGTH'), lengthFailure)
  }
  assert.equal(acceptsStroke(reference, [[.1, .4], [.304, .4]]), true)
  assert.equal(acceptsStroke(reference, reference.toReversed()), false)
})

test('BR-14: three errors at stroke two trigger hint only within the same attempt; reset clears it', () => {
  const first = [[.1, .2], [.8, .2]], second = [[.1, .7], [.8, .7]]
  const correctFirst = { type: 'STROKE', points: first }
  const wrongSecond = { type: 'STROKE', points: second.toReversed() }
  const events = [correctFirst, wrongSecond, wrongSecond, wrongSecond]
  const result = gradeAttempt([first, second], events)
  assert.equal(result.used_hint, true)
  assert.equal(result.stroke_error_count, 3)
  assert.equal(result.is_passed, false)
  for (let attempt = 0; attempt < 3; attempt++) {
    assert.equal(gradeAttempt([first, second], [correctFirst, wrongSecond]).used_hint, false)
  }
  assert.equal(gradeAttempt([first, second], []).stroke_error_count, 0)
})

test('stroke feedback distinguishes direction, length, position and sequence without changing grade', () => {
  const a = [[.1, .2], [.8, .2]], b = [[.1, .7], [.8, .7]]
  assert.match(writingFeedback([a, b], 0, a.toReversed()), /Hướng nét 1/)
  assert.match(writingFeedback([a, b], 0, [[.1, .2], [.11, .2]]), /quá ngắn hoặc quá dài/)
  assert.match(writingFeedback([a, b], 0, b), /thứ tự/)
  assert.match(writingFeedback([a], 0, [[.1, .6], [.8, .6]]), /Vị trí/)
  for (const p of [a, a.toReversed(), b]) assert.equal(inspectStroke(a, p).accepted, acceptsStroke(a, p))
})
