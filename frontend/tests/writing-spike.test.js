import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { acceptsStroke, gradeAttempt, resample, sampleSvgPath } from '../tools/writing-spike/grader.js'

const line = [[0.1, 0.2], [0.8, 0.2]]
test('direction: short lines, bends and loops reject reverse travel without rejecting translation', () => {
  const strokes = [
    [[0.4, 0.4], [0.43, 0.42]],
    [[0.2, 0.2], [0.24, 0.2], [0.24, 0.24]],
    Array.from({ length: 65 }, (_, i) => [0.5 + 0.08 * Math.cos(i * Math.PI / 32),
      0.5 + 0.08 * Math.sin(i * Math.PI / 32)]),
  ]
  for (const stroke of strokes) {
    assert.equal(acceptsStroke(stroke, stroke.toReversed()), false)
    assert.equal(acceptsStroke(stroke, stroke.map(([x, y]) => [x + 0.01, y - 0.01])), true)
    assert.equal(acceptsStroke(stroke, resample(stroke, 24)), true)
  }
})
test('20-character spike: every reference stroke rejects reverse direction', () => {
  for (const glyph of 'あいうえおかきくけこ日月火水木金土人山川') {
    const code = glyph.codePointAt(0).toString(16).padStart(5, '0')
    const svg = readFileSync(new URL('../src/features/practice/assets/strokes/' + code + '.svg', import.meta.url), 'utf8')
    const box = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(svg)
    for (const path of svg.matchAll(/<path\b[^>]*\bid="kvg:[^"]+-s\d+"[^>]*\bd="([^"]+)"/g)) {
      const stroke = sampleSvgPath(path[1], Number(box[1]), Number(box[2]))
      assert.equal(acceptsStroke(stroke, stroke), true, glyph + ' forward')
      assert.equal(acceptsStroke(stroke, stroke.toReversed()), false, glyph + ' reversed')
    }
  }
})
test('spike: resampling preserves position, endpoints and direction', () => {
  const sampled = resample(line)
  assert.equal(sampled.length, 32)
  assert.deepEqual(sampled[0], line[0])
  assert.deepEqual(sampled.at(-1), line.at(-1))
  assert.equal(acceptsStroke(line, line.toReversed()), false)
  assert.throws(() => resample([[0, 0], [0, 0]]))
  assert.throws(() => resample([[0, 0], [NaN, 0]]))
})
test('BR-14: hints, errors and completion affect result independently', () => {
  const right = { type: 'STROKE', points: line }
  const wrong = { type: 'STROKE', points: [[0, 0], [0.01, 0]] }
  assert.equal(gradeAttempt([line], [right]).is_passed, true)
  assert.equal(gradeAttempt([line], [wrong, wrong, right]).is_passed, true)
  assert.deepEqual(gradeAttempt([line], [wrong, wrong, wrong, right]), {
    complete: true, stroke_error_count: 3, used_hint: true, is_passed: false,
  })
  assert.equal(gradeAttempt([line], [{ type: 'HINT' }, right]).is_passed, false)
  assert.equal(gradeAttempt([line, line], [right]).is_passed, false)
  assert.equal(gradeAttempt([line], [right], 'TRACE').is_passed, null)
  assert.throws(() => gradeAttempt([line], [right, right]))
})
test('parser: relative cubic and smooth control reflection; fail closed on unsupported commands', () => {
  const points = sampleSvgPath('M0,0c0,10,10,10,10,0s10,-10,10,0', 20, 20)
  assert.deepEqual(points[0], [0, 0])
  assert.deepEqual(points.at(-1), [1, 0])
  assert.ok(points.some((p) => p[1] > 0))
  assert.ok(points.some((p) => p[1] < 0))
  assert.throws(() => sampleSvgPath('M0 0L10 10', 20, 20))
})
