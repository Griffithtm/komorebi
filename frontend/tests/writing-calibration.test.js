import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { acceptsStroke, gradeAttempt, resample } from '../tools/writing-spike/grader.js'
import { compareReferences, referenceForGlyph, strokeEvents, syntheticControls } from '../tools/writing-spike/benchmark.js'

test('BR-14: reject reversed/missing/tiny strokes at every index and all distinct stroke-order pairs', () => {
  const controls = syntheticControls()
  assert.equal(controls.categories.reversed_stroke, 64)
  assert.equal(controls.categories.swapped_pair, 90)
  assert.deepEqual(controls.failures, [])
  assert.deepEqual(controls.errors, [])
})

test('external Tomoe calibration remains sourced and separate from comparison characters', () => {
  const load = (partition) => JSON.parse(readFileSync(new URL('./fixtures/tomoe-writing-' + partition + '.json', import.meta.url), 'utf8'))
  const calibration = load('calibration'), comparison = load('comparison')
  assert.equal(calibration.license, 'CC-BY-4.0')
  assert.equal(calibration.source_sha256, '41d50c6ae4df24bac0c53f9ddc8a3d1eb96e436c4ab544b8c5b9b61dc267e8f4')
  assert.equal(calibration.records.length, 29)
  const glyphs = new Set(calibration.records.map((row) => row.glyph))
  assert.equal(glyphs.size, 20)
  assert.ok(comparison.records.every((row) => !glyphs.has(row.glyph)))
  const result = compareReferences(calibration.records)
  assert.equal(result.errors, 0)
  assert.ok(result.accepted / result.total >= 0.9, JSON.stringify(result.cases.filter((row) => !row.is_passed)))
})

test('BR-14: nearby strokes of 金 cannot be exchanged under the wider candidate tolerance', () => {
  const reference = referenceForGlyph('金'), swapped = reference.slice()
  ;[swapped[2], swapped[3]] = [swapped[3], swapped[2]]
  assert.equal(acceptsStroke(reference[2], swapped[2]), true)
  assert.equal(gradeAttempt(reference, strokeEvents(swapped)).is_passed, false)
})

test('BR-14: errors at a later stroke count per attempt and per current stroke independently', () => {
  const reference = referenceForGlyph('あ'), first = { type: 'STROKE', points: reference[0] }
  const wrong = { type: 'STROKE', points: reference[1].toReversed() }
  const tail = strokeEvents(reference.slice(1))
  const two = gradeAttempt(reference, [first, wrong, wrong, ...tail])
  assert.equal(two.is_passed, true)
  assert.equal(two.stroke_error_count, 2)
  const three = gradeAttempt(reference, [first, wrong, wrong, wrong, ...tail])
  assert.equal(three.complete, true)
  assert.equal(three.used_hint, true)
  assert.equal(three.is_passed, false)
  const spread = gradeAttempt(reference, [wrong, first, wrong, ...tail])
  assert.equal(spread.stroke_error_count, 2)
  assert.equal(spread.used_hint, false)
  assert.equal(spread.is_passed, true)
  assert.equal(gradeAttempt(reference, [first, { type: 'HINT' }, ...tail]).is_passed, false)
  assert.equal(gradeAttempt(reference, [first, ...tail], 'TRACE').is_passed, null)
})

test('empty references, invalid resampling and trailing events cannot produce a passing attempt', () => {
  assert.throws(() => gradeAttempt([], []), /Invalid attempt/)
  for (const count of [0, 1, -1, 2.5, NaN]) assert.throws(() => resample([[0, 0], [1, 1]], count), /Invalid sample count/)
  const reference = referenceForGlyph('く')
  assert.equal(gradeAttempt(reference, []).is_passed, false)
  assert.throws(() => gradeAttempt(reference, [...strokeEvents(reference), { type: 'HINT' }]), /after completion/)
})
