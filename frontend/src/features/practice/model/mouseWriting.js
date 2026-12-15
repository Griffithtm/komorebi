export const isWritingMouse = (event) => event.pointerType === 'mouse' && event.isPrimary && event.button === 0

export function writingPoint(event, rect) {
  return [Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)),
    Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height))]
}

export function writingInput(reference, activity, events, id = crypto.randomUUID()) {
  return { client_attempt_id: id, item_id: reference.item_id, activity,
    reference_version: reference.reference_version, grader_version: reference.grader_version, events }
}
