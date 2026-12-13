import { httpClient } from '../../../shared/api/httpClient.js'

export async function listPublishedGrammar({ level, status, signal }) {
  const query = new URLSearchParams({ level })
  if (status) query.set('status', status)
  const result = await httpClient('/api/v1/grammar?' + query, { signal })
  if (!Array.isArray(result?.items)) throw new Error('Máy chủ trả danh sách ngữ pháp không hợp lệ.')
  return result.items
}

export async function getPublishedGrammar({ id, signal }) {
  const detail = await httpClient('/api/v1/grammar/' + encodeURIComponent(id), { signal })
  if (detail?.id !== id || !Array.isArray(detail.examples))
    throw new Error('Máy chủ trả điểm ngữ pháp không hợp lệ.')
  return detail
}

export async function getGrammarExercises({ id, signal }) {
  const result = await httpClient('/api/v1/grammar/' + encodeURIComponent(id) + '/exercises', { signal })
  if (!Number.isInteger(result?.version_no) || !Array.isArray(result.questions))
    throw new Error('Máy chủ trả bài tập ngữ pháp không hợp lệ.')
  return result
}

export function submitGrammarExercises({ id, attempt, signal }) {
  return httpClient('/api/v1/grammar/' + encodeURIComponent(id) + '/exercises/submit', {
    method: 'POST', signal, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(attempt),
  })
}
