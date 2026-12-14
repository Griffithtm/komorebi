// Spike only: no API, persistence, XP or production writer integration.
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])

export function resample(points, count = 32) {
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
  return ratio >= 0.5 && ratio <= 1.8 &&
    segments > 0 && direction / segments >= 0.5 &&
    distance(expected[0], actual[0]) / diagonal <= 0.15 &&
    distance(expected.at(-1), actual.at(-1)) / diagonal <= 0.15 &&
    expected.reduce((sum, p, i) => sum + distance(p, actual[i]), 0) / 32 / diagonal <= 0.10
}

export function gradeAttempt(reference, events, activity = 'RECALL') {
  if (!['TRACE', 'RECALL'].includes(activity)) throw new Error('Unsupported activity')
  let index = 0, errors = 0, currentErrors = 0, hint = false
  for (const event of events) {
    if (index === reference.length) throw new Error('Event after completion')
    if (event.type === 'HINT') { hint = true; continue }
    if (event.type !== 'STROKE') throw new Error('Invalid event')
    if (acceptsStroke(reference[index], event.points)) { index++; currentErrors = 0 }
    else { errors++; currentErrors++; if (currentErrors >= 3) hint = true }
  }
  const complete = index === reference.length
  return { complete, stroke_error_count: errors, used_hint: hint,
    is_passed: activity === 'TRACE' ? null : complete && errors <= 2 && !hint }
}

// Controlled parser for the M/m, C/c and S/s commands in the selected 20 files.
// Unsupported commands fail explicitly; this is not a general SVG parser.
export function sampleSvgPath(path, width, height) {
  const tokens = path.match(/[a-zA-Z]|[-+]?(?:\d*\.\d+|\d+\.?\d*)(?:[eE][-+]?\d+)?/g) ?? []
  let i = 0, command, current = [0, 0], control = null
  const points = []
  function number() {
    const token = tokens[i++]
    if (token === undefined || !Number.isFinite(Number(token))) throw new Error('Invalid SVG number')
    return Number(token)
  }
  while (i < tokens.length) {
    if (/^[a-zA-Z]$/.test(tokens[i])) command = tokens[i++]
    if (!['M', 'm', 'C', 'c', 'S', 's'].includes(command)) throw new Error('Unsupported SVG command: ' + command)
    const relative = command === command.toLowerCase()
    const point = () => [number(), number()].map((v, axis) => v + (relative ? current[axis] : 0))
    if (command.toUpperCase() === 'M') {
      current = point(); points.push(current); control = null
      // Additional move pairs would be implicit line commands, outside this spike parser.
      command = 'UNSUPPORTED_IMPLICIT_LINE'
      continue
    }
    const first = command.toUpperCase() === 'S'
      ? (control ? current.map((v, axis) => 2 * v - control[axis]) : current) : point()
    const second = point(), end = point(), origin = current
    for (let step = 1; step <= 128; step++) {
      const t = step / 128, u = 1 - t
      points.push(origin.map((v, axis) => u ** 3 * v + 3 * u * u * t * first[axis] +
        3 * u * t * t * second[axis] + t ** 3 * end[axis]))
    }
    current = end; control = second
  }
  return points.map(([x, y]) => [x / width, y / height])
}
