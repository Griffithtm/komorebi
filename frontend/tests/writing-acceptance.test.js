import assert from 'node:assert/strict'
import test from 'node:test'
import { prepare, evaluate } from '../tools/writing-spike/acceptance.js'

// Unit fixtures only, never human acceptance evidence.
const encode = (value) => Buffer.from(JSON.stringify(value))
function fixture() {
  const sample = (id, points) => ({ sample_id: id, glyph: '一', split: 'holdout',
    strokes: [{ pointer_type: 'mouse', points }] })
  const good = sample('new-good', [[.1, .5], [.8, .5]])
  const bad = sample('new-bad', [[.8, .5], [.1, .5]])
  const corpus = encode({ format: 'bf02-human-corpus-v1', samples: [good, bad] })
  const calibration = encode({ format: 'bf02-human-corpus-v1', samples: [sample('old', [[.1, .4], [.8, .4]])] })
  const reference = encode({ 'kanjivg/04e00.svg': [[[.1, .5], [.8, .5]]] })
  const manifest = prepare(corpus, calibration, reference)
  manifest.frozen_at = '2026-01-01T00:00:00Z'
  manifest.criteria_approved_by = 'Unit fixture reviewer'
  manifest.reviews = [{ sample_id: good.sample_id, label: 'CORRECT', reviewer: 'Unit fixture' },
    { sample_id: bad.sample_id, label: 'INCORRECT', reviewer: 'Unit fixture' }]
  return { corpus, calibration, reference, manifest, sample }
}
test('acceptance measures verified labels and never grants quality approval', () => {
  const f = fixture(), result = evaluate(f.corpus, f.calibration, f.reference, f.manifest)
  assert.equal(result.status, 'MEASURED')
  assert.deepEqual(result.confusion_matrix, { tp: 1, fn: 0, fp: 0, tn: 1 })
  assert.equal(result.metrics.recall, 1)
  assert.equal(result.metrics.false_acceptance_rate, 0)
  assert.equal(result.proposed_criteria_met, true)
  assert.equal(result.quality_gate_approved, false)
})
test('missing review, stale hashes, absent freeze or unapproved criteria block measurement', () => {
  for (const patch of [{ reviews: [] }, { frozen_at: null }, { criteria_approved_by: null },
    { corpus_sha256: 'wrong' }, { grader_version: 'old' }, { minimum_recall: 0 }]) {
    const f = fixture()
    assert.equal(evaluate(f.corpus, f.calibration, f.reference, { ...f.manifest, ...patch }).status, 'BLOCKED')
  }
})
test('copied coordinates cannot become independent holdout by changing IDs', () => {
  const f = fixture()
  const calibration = encode({ samples: [f.sample('different-id', [[.1, .5], [.8, .5]])] })
  const manifest = { ...f.manifest, calibration_sha256: prepare(f.corpus, calibration, f.reference).calibration_sha256 }
  const result = evaluate(f.corpus, calibration, f.reference, manifest)
  assert.equal(result.status, 'BLOCKED')
  assert.ok(result.reasons.some((s) => s.includes('Trùng calibration')))
})
test('calibration split and UNSURE labels cannot count as accepted evidence', () => {
  const f = fixture(), data = JSON.parse(f.corpus)
  data.samples[0].split = 'calibration'
  const corpus = encode(data), manifest = { ...f.manifest, corpus_sha256: prepare(corpus, f.calibration, f.reference).corpus_sha256 }
  assert.equal(evaluate(corpus, f.calibration, f.reference, manifest).status, 'BLOCKED')
  f.manifest.reviews[0].label = 'UNSURE'
  assert.equal(evaluate(f.corpus, f.calibration, f.reference, f.manifest).status, 'BLOCKED')
})

test('long raw capture is measured through the production writer point limit', () => {
  const f = fixture(), data = JSON.parse(f.corpus)
  data.samples[0].strokes[0].points = Array.from({ length: 273 }, (_, i) => [.1 + .7 * i / 272, .5])
  const corpus = encode(data), before = corpus.toString()
  const manifest = { ...f.manifest, corpus_sha256: prepare(corpus, f.calibration, f.reference).corpus_sha256 }
  const result = evaluate(corpus, f.calibration, f.reference, manifest)
  assert.equal(result.status, 'MEASURED')
  assert.equal(result.rows[0].is_passed, true)
  assert.equal(corpus.toString(), before)
  assert.equal(result.quality_gate_approved, false)
})
