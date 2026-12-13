import { httpClient } from '../../../shared/api/httpClient.js'

function gradebookPath(classId, assignmentId) {
  return '/api/v1/classes/' + encodeURIComponent(classId) + '/assignments/' + encodeURIComponent(assignmentId) + '/gradebook'
}

export function readGradebook(classId, assignmentId, signal) {
  return httpClient(gradebookPath(classId, assignmentId), { signal })
}

export function saveGradebookComment(classId, assignmentId, learnerId, comment) {
  return httpClient(gradebookPath(classId, assignmentId) + '/' + encodeURIComponent(learnerId), {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ comment }),
  })
}
