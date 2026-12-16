import { gradeAttempt } from './writingGrader.js'

export function writingDraftKey(userId, itemId, guest = false) {
  const owner = guest ? 'guest' : /^[1-9][0-9]*$/.test(userId ?? '') ? userId : null
  return owner && /^[1-9][0-9]*$/.test(itemId ?? '') ? `komorebi:writing:${owner}:${itemId}` : null
}

export function readWritingDraft(key, reference) {
  if (!key) return null
  try {
    const value = JSON.parse(globalThis.sessionStorage?.getItem(key) ?? 'null')
    if (!value || value.item_id !== reference.item_id) return null
    if (value.reference_version !== reference.reference_version || value.grader_version !== reference.grader_version)
      return { outdated: true }
    if (!['TRACE', 'RECALL'].includes(value.activity) || !['CROSS', 'PLAIN'].includes(value.grid) ||
      !Array.isArray(value.events) || value.events.length > 256 ||
      value.events.filter((event) => event?.type === 'STROKE').length > 128 ||
      value.events.some((event) => !event || (event.type === 'HINT' ? Object.keys(event).length !== 1 : (event.type !== 'STROKE' ||
        Object.keys(event).length !== 2 ||
        !Array.isArray(event.points) || event.points.length < 2 || event.points.length > 256 ||
        event.points.some((point) => !Array.isArray(point) || point.length !== 2 ||
          point.some((coordinate) => !Number.isFinite(coordinate) || coordinate < 0 || coordinate > 1)) ||
        event.points.every((point) => point[0] === event.points[0][0] && point[1] === event.points[0][1]))))) return null
    // Recompute feedback from strokes; cached grades and XP are never authoritative.
    gradeAttempt(reference.strokes.map(({ points }) => points), value.events, value.activity)
    const submission = value.submission ?? null
    if (submission && (Object.keys(submission).length !== 6 || !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(submission.client_attempt_id ?? '') ||
      submission.item_id !== reference.item_id || submission.activity !== value.activity ||
      submission.reference_version !== reference.reference_version || submission.grader_version !== reference.grader_version ||
      !value.events.some((event) => event.type === 'STROKE') || JSON.stringify(submission.events) !== JSON.stringify(value.events))) return null
    return { activity: value.activity, grid: value.grid, events: value.events, submission }
  } catch { return null }
}

export function writeWritingDraft(key, value) {
  if (!key) return false
  try { globalThis.sessionStorage.setItem(key, JSON.stringify(value)); return true }
  catch { return false }
}
