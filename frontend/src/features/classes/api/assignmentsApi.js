import { httpClient } from '../../../shared/api/httpClient.js'

const classesPath = '/api/v1/classes'
const assignmentPath = (classId, id) => `${classesPath}/${encodeURIComponent(classId)}/assignments` +
  (id ? '/' + encodeURIComponent(id) : '')

export function listAssignments(role, signal) {
  return httpClient(`${classesPath}/${role === 'teacher' ? 'teaching/assignments' : 'my-assignments'}`, { signal })
}

export function listAssignmentContent(type, search, signal) {
  const query = new URLSearchParams({ type, q: search })
  return httpClient(`${classesPath}/assignment-content?${query}`, { signal })
}

function send(path, method, body) {
  return httpClient(path, {
    method,
    ...(body ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}),
  })
}

export function createAssignment(classId, input) {
  return send(assignmentPath(classId), 'POST', input)
}

export function changeAssignmentDeadline(classId, id, dueAt) {
  return send(assignmentPath(classId, id), 'PATCH', { due_at: dueAt })
}

export function closeAssignment(classId, id) {
  return send(assignmentPath(classId, id) + '/close', 'POST')
}
