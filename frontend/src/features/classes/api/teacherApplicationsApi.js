import { httpClient } from '../../../shared/api/httpClient.js'

const applicationPath = '/api/v1/classes/teacher-applications'
const reviewPath = '/api/v1/admin/teacher-applications'

function post(path, body) {
  return httpClient(path, {
    method: 'POST',
    ...(body === undefined ? {} : {
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  })
}

export async function getOwnTeacherApplication(_, signal) {
  const { application } = await httpClient(`${applicationPath}/me`, { signal })
  return application
}

export function submitTeacherApplication(details) {
  return post(applicationPath, details)
}

export function withdrawTeacherApplication(id) {
  return post(`${applicationPath}/${encodeURIComponent(id)}/withdraw`)
}

export async function listTeacherApplicationsForReview(filters = {}, signal) {
  const actualSignal = filters instanceof AbortSignal ? filters : signal
  const params = filters instanceof AbortSignal ? {} : (filters ?? {})
  const search = new URLSearchParams()
  if (params.status) search.set('status', params.status)
  if (params.q) search.set('q', params.q)
  const query = search.toString() ? '?' + search.toString() : ''
  const { items } = await httpClient(`${reviewPath}${query}`, { signal: actualSignal })
  return items
}

export function getTeacherApplicationForReview(id, signal) {
  return httpClient(`${reviewPath}/${encodeURIComponent(id)}`, { signal })
}

export function decideTeacherApplication(id, decision, reason) {
  return httpClient(`${reviewPath}/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: decision, reason }),
  })
}

export async function listManagedTeachers(_, signal) {
  const { items } = await httpClient('/api/v1/admin/teachers', { signal })
  return items
}

export function changeTeacherStatus(id, action, reason) {
  return post(`${reviewPath}/${encodeURIComponent(id)}/status`, { action, reason })
}
