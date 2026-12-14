import { httpClient } from '../../../shared/api/httpClient.js'

export function readStudyPage(screen, signal) {
  return httpClient(screen === 'review' ? '/api/v1/study/review' : '/api/v1/study/progress', { signal })
}

export async function readItemMastery(id, signal) {
  if (typeof id !== 'string' || !/^[1-9][0-9]*$/.test(id))
    throw new TypeError('Mã mục học không hợp lệ.')

  const result = await httpClient('/api/v1/study/items/' + encodeURIComponent(id) + '/mastery', { signal })
  const due = result?.due_on
  const validDate = typeof due === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(due) &&
    Number.isFinite(Date.parse(due + 'T00:00:00Z')) &&
    new Date(due + 'T00:00:00Z').toISOString().slice(0, 10) === due
  if (!result || Array.isArray(result) || !Number.isInteger(result.mastery_level) ||
    result.mastery_level < 0 || result.mastery_level > 5 || !(due === null || validDate))
    throw new Error('Máy chủ trả mức thuộc không hợp lệ.')
  return result
}
