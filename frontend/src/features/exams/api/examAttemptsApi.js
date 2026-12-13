import { httpClient } from '../../../shared/api/httpClient.js'

const base = '/api/v1/exam-attempts'
const path = (id) => base + '/' + encodeURIComponent(id)

function json(method, body, signal) {
  return { method, signal, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
}

export async function listExamAttempts({ signal } = {}) {
  const result = await httpClient(base, { signal })
  if (!Array.isArray(result?.items)) throw new Error('Máy chủ trả lịch sử làm đề không hợp lệ.')
  return result.items
}

export function startExamAttempt({ id, mode, signal }) {
  return httpClient(base, json('POST', { exam_id: id, mode }, signal))
}

export function getExamAttempt({ id, signal }) {
  return httpClient(path(id), { signal })
}

export function saveExamAnswer({ id, questionId, option }) {
  return httpClient(path(id) + '/answers/' + encodeURIComponent(questionId),
    json('PUT', { option_no: option }))
}

export function submitExamSection({ id, section }) {
  return httpClient(path(id) + '/submit', json('POST', { section }))
}

export function abandonExamAttempt({ id }) {
  return httpClient(path(id) + '/abandon', { method: 'POST' })
}
