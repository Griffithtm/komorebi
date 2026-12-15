import assert from 'node:assert/strict'
import test from 'node:test'
import { writingFeedback } from '../src/features/practice/model/writingFeedback.js'
import { inspectStroke, acceptsStroke } from '../src/features/practice/model/writingGrader.js'

test('v2 length policy rejects under half and over 180 percent without removing other checks', () => {
  const reference = [[.1, .4], [.5, .4]]
  for (const [ratio, lengthFailure] of [[.49, true], [.51, false], [1.79, false], [1.81, true]]) {
    const input = [[.1, .4], [.1 + .4 * ratio, .4]]
    assert.equal(inspectStroke(reference, input).failures.includes('LENGTH'), lengthFailure)
  }
  assert.equal(acceptsStroke(reference, [[.1, .4], [.304, .4]]), true)
  assert.equal(acceptsStroke(reference, reference.toReversed()), false)
})

test('stroke feedback distinguishes direction, length, position and sequence without changing grade', () => {
  const a = [[.1, .2], [.8, .2]], b = [[.1, .7], [.8, .7]]
  assert.match(writingFeedback([a, b], 0, a.toReversed()), /Hướng nét 1/)
  assert.match(writingFeedback([a, b], 0, [[.1, .2], [.11, .2]]), /quá ngắn hoặc quá dài/)
  assert.match(writingFeedback([a, b], 0, b), /thứ tự/)
  assert.match(writingFeedback([a], 0, [[.1, .6], [.8, .6]]), /Vị trí/)
  for (const p of [a, a.toReversed(), b]) assert.equal(inspectStroke(a, p).accepted, acceptsStroke(a, p))
})
