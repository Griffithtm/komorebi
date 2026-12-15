import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { candidateCriteria, gradeAttempt, resample, sampleSvgPath } from './grader.js'

export const calibrationGlyphs = [...'あいうえおかきくけこ日月火水木金土人山川']

export function referenceForGlyph(glyph) {
  if (typeof glyph !== 'string' || Array.from(glyph).length !== 1) throw new Error('Invalid reference glyph')
  const code = glyph.codePointAt(0).toString(16).padStart(5, '0')
  const svg = readFileSync(new URL('../../src/features/practice/assets/strokes/' + code + '.svg', import.meta.url), 'utf8')
  const box = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(svg)
  const paths = [...svg.matchAll(/<path\b[^>]*\bid="kvg:[^"]+-s\d+"[^>]*\bd="([^"]+)"/g)]
  if (!box || !paths.length) throw new Error('Unavailable reference: ' + glyph)
  return paths.map((path) => resample(sampleSvgPath(path[1], Number(box[1]), Number(box[2]))))
}

export function strokeEvents(strokes) {
  return strokes.map((points) => ({ type: 'STROKE', points }))
}

export function compareReferences(records) {
  const cases = records.map(({ glyph, strokes }) => {
    const reference = referenceForGlyph(glyph)
    try {
      const grade = gradeAttempt(reference, strokeEvents(strokes))
      return { glyph, submitted_strokes: strokes.length, reference_strokes: reference.length, ...grade }
    } catch (error) {
      return { glyph, submitted_strokes: strokes.length, reference_strokes: reference.length, error: error.message }
    }
  })
  return { total: cases.length, accepted: cases.filter((row) => row.is_passed).length,
    errors: cases.filter((row) => row.error).length, cases }
}

export function syntheticControls() {
  const cases = []
  function check(glyph, category, reference, strokes, expected, target) {
    let actual = false, error
    try { actual = gradeAttempt(reference, strokeEvents(strokes)).is_passed }
    catch (failure) { error = failure.message }
    cases.push({ glyph, category, target, expected, actual, ...(error ? { error } : {}) })
  }
  for (const glyph of calibrationGlyphs) {
    const reference = referenceForGlyph(glyph)
    check(glyph, 'reference_copy', reference, reference, true)
    check(glyph, 'small_translation', reference,
      reference.map((stroke) => stroke.map(([x, y]) => [x + 0.01, y - 0.01])), true)
    for (let i = 0; i < reference.length; i++) {
      const reversed = reference.slice()
      reversed[i] = reversed[i].toReversed()
      check(glyph, 'reversed_stroke', reference, reversed, false, i + 1)
      check(glyph, 'missing_stroke', reference, reference.filter((_, index) => index !== i), false, i + 1)
      const tiny = reference.slice(), center = reference[i][Math.floor(reference[i].length / 2)]
      tiny[i] = reference[i].map(([x, y]) => [center[0] + (x - center[0]) * 0.05, center[1] + (y - center[1]) * 0.05])
      check(glyph, 'tiny_stroke', reference, tiny, false, i + 1)
      for (let j = i + 1; j < reference.length; j++) {
        const swapped = reference.slice()
        ;[swapped[i], swapped[j]] = [swapped[j], swapped[i]]
        check(glyph, 'swapped_pair', reference, swapped, false, [i + 1, j + 1])
      }
    }
  }
  return { origin: 'Synthetic from KanjiVG; not human handwriting', total: cases.length,
    failures: cases.filter((row) => row.actual !== row.expected), errors: cases.filter((row) => row.error),
    categories: Object.fromEntries([...new Set(cases.map((row) => row.category))].map((category) =>
      [category, cases.filter((row) => row.category === category).length])) }
}

export function benchmark(corpusPath) {
  const fixture = (name) => JSON.parse(readFileSync(new URL('../../tests/fixtures/tomoe-writing-' + name + '.json', import.meta.url), 'utf8'))
  const calibration = fixture('calibration'), comparison = fixture('comparison')
  const result = { primary: 'KanjiVG', external_source: calibration.source,
    external_source_sha256: calibration.source_sha256,
    candidate: candidateCriteria,
    calibration: compareReferences(calibration.records), comparison: compareReferences(comparison.records),
    controls: syntheticControls(), quality_gate_passed: false,
    remaining_gate: 'Mouse-only quality review and approval required; touch/pen are out of scope. Reference datasets are not BR-14 labels for user attempts.' }
  if (corpusPath) {
    const corpus = JSON.parse(readFileSync(corpusPath, 'utf8'))
    if (corpus.format !== 'bf02-human-corpus-v1' || !Array.isArray(corpus.samples)) throw new Error('Invalid corpus')
    const rows = corpus.samples.map((sample) => ({ scenario: sample.requested_scenario,
      split: sample.split, devices: [...new Set(sample.strokes.map((stroke) => stroke.pointer_type))],
      ...compareReferences([{ glyph: sample.glyph, strokes: sample.strokes.map((stroke) => stroke.points) }]).cases[0] }))
    result.user_corpus = { labels: 'Writer-confirmed scenario; not independent correctness review', total: rows.length,
      holdout: rows.filter((row) => row.split === 'holdout').length, devices: [...new Set(rows.flatMap((row) => row.devices))],
      groups: [...new Set(rows.map((row) => row.scenario))].map((scenario) => {
        const items = rows.filter((row) => row.scenario === scenario)
        return { scenario, total: items.length, accepted: items.filter((row) => row.is_passed).length,
          errors: items.filter((row) => row.error).length }
      }) }
  }
  return result
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = benchmark(process.argv[2])
  console.log(JSON.stringify(result, null, 2))
  if (result.controls.failures.length || result.controls.errors.length) process.exitCode = 1
}
