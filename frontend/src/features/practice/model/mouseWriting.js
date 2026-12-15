import { resample } from './writingGrader.js'

export const isWritingMouse = (event) => event.pointerType === 'mouse' && event.isPrimary && event.button === 0

export function appendWritingPoint(points, point) {
  const next = [...points, point]
  if (next.length <= 256) return next
  return next.some((p) => p[0] !== next[0][0] || p[1] !== next[0][1]) ? resample(next, 128) : next.slice(-128)
}

export function finishWritingPoints(points, end) {
  const next = [...points, end]
  if (next.length > 256 && next.every((p) => p[0] === next[0][0] && p[1] === next[0][1])) return [next[0], end]
  return next.length > 256 ? resample(next, 256) : next
}

// Raw collector records down, moves, up. Reproduce the writer's bounded request, leaving raw data untouched.
export function writingRequestPoints(raw) {
  let points = [raw[0]]
  for (let i = 1; i < raw.length - 1; i++) points = appendWritingPoint(points, raw[i])
  return finishWritingPoints(points, raw.at(-1))
}

export function writingPoint(event, rect) {
  return [Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)),
    Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height))]
}

export function writingInput(reference, activity, events, id = crypto.randomUUID()) {
  return { client_attempt_id: id, item_id: reference.item_id, activity,
    reference_version: reference.reference_version, grader_version: reference.grader_version, events }
}
