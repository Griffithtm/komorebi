import { readFileSync } from 'node:fs'
import { acceptsStroke, gradeAttempt, resample, sampleSvgPath } from './grader.js'

const glyphs = [...'あいうえおかきくけこ日月火水木金土人山川']
const results = []
for (const glyph of glyphs) {
  const code = glyph.codePointAt(0).toString(16).padStart(5, '0')
  const svg = readFileSync(new URL('../../src/features/practice/assets/strokes/' + code + '.svg', import.meta.url), 'utf8')
  const box = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(svg)
  if (!box) throw new Error('Unsupported viewBox: ' + glyph)
  const paths = [...svg.matchAll(/<path\b[^>]*\bid="kvg:[^"]+-s\d+"[^>]*\bd="([^"]+)"/g)]
  if (!paths.length) throw new Error('No strokes: ' + glyph)
  const reference = paths.map((path) => sampleSvgPath(path[1], Number(box[1]), Number(box[2])))
  const strokes = reference.map((points) => ({ type: 'STROKE', points }))
  let accepted = 0, rejected = 0, wrong = 0, wrongAccepted = 0
  const categories = {}
  for (const points of reference) {
    // Synthetic perturbations test code consistency, not handwriting recognition accuracy.
    for (const input of [points, resample(points, 24), points.map(([x, y]) => [x + 0.01, y - 0.01])]) {
      if (acceptsStroke(points, input)) accepted++; else rejected++
    }
    const center = points[Math.floor(points.length / 2)]
    const negatives = {
      reversed: points.toReversed(),
      shifted: points.map(([x, y]) => [(x + 0.5) % 1, y]),
      tiny: points.map(([x, y]) => [center[0] + (x - center[0]) * 0.05, center[1] + (y - center[1]) * 0.05]),
    }
    for (const [category, input] of Object.entries(negatives)) {
      wrong++
      const passed = acceptsStroke(points, input)
      if (passed) wrongAccepted++
      categories[category] = (categories[category] ?? 0) + Number(passed)
    }
  }
  const zero = gradeAttempt(reference, strokes)
  const wrongStroke = { type: 'STROKE', points: reference[0].map(([x, y]) => [x * 0.01, y * 0.01]) }
  const two = gradeAttempt(reference, [wrongStroke, wrongStroke, ...strokes])
  const three = gradeAttempt(reference, [wrongStroke, wrongStroke, wrongStroke, ...strokes])
  const hinted = gradeAttempt(reference, [{ type: 'HINT' }, ...strokes])
  const incomplete = gradeAttempt(reference, strokes.slice(0, -1))
  const trace = gradeAttempt(reference, strokes, 'TRACE')
  const businessPass = zero.is_passed && two.is_passed && !three.is_passed && three.used_hint &&
    !hinted.is_passed && !incomplete.is_passed && trace.is_passed === null
  const swapped = reference.length > 1 ? gradeAttempt(reference, [strokes[1], strokes[0], ...strokes.slice(2)]) : null
  results.push({ glyph, strokes: reference.length, synthetic_positive: { accepted, rejected },
    synthetic_negative: { total: wrong, accepted: wrongAccepted, accepted_by_category: categories },
    business_pass: businessPass, swapped_order_passed: swapped?.is_passed ?? null })
}
const positive = results.reduce((s, r) => s + r.synthetic_positive.accepted, 0)
const positiveTotal = results.reduce((s, r) => s + r.synthetic_positive.accepted + r.synthetic_positive.rejected, 0)
const negativeTotal = results.reduce((s, r) => s + r.synthetic_negative.total, 0)
const falseAccepts = results.reduce((s, r) => s + r.synthetic_negative.accepted, 0)
console.log(JSON.stringify({ fixture_type: 'synthetic_from_KanjiVG_not_human',
  human_mouse_tested: false, input_scope: 'mouse_only', xp_database_calls: 0,
  summary: { glyphs: results.length, positive, positiveTotal, negativeTotal, falseAccepts,
    businessPass: results.every((r) => r.business_pass),
    wrongOrderAccepted: results.filter((r) => r.swapped_order_passed).map((r) => r.glyph) }, results }, null, 2))
