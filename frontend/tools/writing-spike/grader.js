export { acceptsStroke, candidateCriteria, gradeAttempt, resample } from '../../src/features/practice/model/writingGrader.js'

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
