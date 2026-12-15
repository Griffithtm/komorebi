export const graderVersion = 'writing-mouse-v1-candidate'
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
export const candidateCriteria = Object.freeze({ minimum_length_ratio: 0.3, maximum_length_ratio: 1.8,
  endpoint_distance: 0.18, mean_distance: 0.12, minimum_direction_cosine: 0.5, closer_stroke_margin: 0.01 })

export function resample(points, count = 32) {
  if (!Number.isInteger(count) || count < 2) throw new RangeError('Invalid sample count')
  if (!Array.isArray(points) || points.length < 2 || points.some((p) =>
    !Array.isArray(p) || p.length !== 2 || p.some((v) => !Number.isFinite(v))))
    throw new Error('Invalid stroke points')
  const lengths = [0]
  for (let i = 1; i < points.length; i++) lengths.push(lengths[i - 1] + distance(points[i - 1], points[i]))
  const total = lengths.at(-1)
  if (total === 0) throw new Error('Zero length stroke')
  let segment = 1
  return Array.from({ length: count }, (_, i) => {
    const target = total * i / (count - 1)
    while (segment < lengths.length - 1 && lengths[segment] < target) segment++
    const size = lengths[segment] - lengths[segment - 1]
    const t = size ? (target - lengths[segment - 1]) / size : 0
    return points[segment].map((v, axis) => points[segment - 1][axis] + t * (v - points[segment - 1][axis]))
  })
}

function length(points) {
  return points.slice(1).reduce((sum, p, i) => sum + distance(points[i], p), 0)
}

function meanDistance(expected, actual) {
  return expected.reduce((sum, point, index) => sum + distance(point, actual[index]), 0) / expected.length / Math.SQRT2
}

export function acceptsStroke(reference, input) {
  const expected = resample(reference)
  const actual = resample(input)
  const diagonal = Math.SQRT2
  const ratio = length(input) / length(reference)
  // Compare travel direction locally: viewBox tolerances alone accept reversed short strokes.
  let direction = 0, segments = 0
  for (let i = 4; i < expected.length; i += 4) {
    const a = expected[i].map((v, axis) => v - expected[i - 4][axis])
    const b = actual[i].map((v, axis) => v - actual[i - 4][axis])
    const magnitude = Math.hypot(...a) * Math.hypot(...b)
    if (magnitude > 1e-12) {
      direction += (a[0] * b[0] + a[1] * b[1]) / magnitude
      segments++
    }
  }
  // Candidate calibrated against external Tomoe references; still subject to the quality gate.
  return ratio >= candidateCriteria.minimum_length_ratio && ratio <= candidateCriteria.maximum_length_ratio &&
    segments > 0 && direction / segments >= candidateCriteria.minimum_direction_cosine &&
    distance(expected[0], actual[0]) / diagonal <= candidateCriteria.endpoint_distance &&
    distance(expected.at(-1), actual.at(-1)) / diagonal <= candidateCriteria.endpoint_distance &&
    meanDistance(expected, actual) <= candidateCriteria.mean_distance
}

export function gradeAttempt(reference, events, activity = 'RECALL') {
  if (!Array.isArray(reference) || !reference.length || !Array.isArray(events)) throw new Error('Invalid attempt')
  if (!['TRACE', 'RECALL'].includes(activity)) throw new Error('Unsupported activity')
  let index = 0, errors = 0, currentErrors = 0, hint = false
  for (const event of events) {
    if (index === reference.length) throw new Error('Event after completion')
    if (event.type === 'HINT') { hint = true; continue }
    if (event.type !== 'STROKE') throw new Error('Invalid event')
    const accepted = acceptsStroke(reference[index], event.points)
    const actual = resample(event.points)
    const expectedDistance = meanDistance(resample(reference[index]), actual)
    // Nearby strokes must not become interchangeable when handwriting tolerances widen.
    const closerStroke = accepted && reference.some((stroke, other) => other !== index &&
      acceptsStroke(stroke, event.points) && meanDistance(resample(stroke), actual) + candidateCriteria.closer_stroke_margin < expectedDistance)
    if (accepted && !closerStroke) { index++; currentErrors = 0 }
    else { errors++; currentErrors++; if (currentErrors >= 3) hint = true }
  }
  const complete = index === reference.length
  return { complete, stroke_error_count: errors, used_hint: hint,
    is_passed: activity === 'TRACE' ? null : complete && errors <= 2 && !hint }
}
