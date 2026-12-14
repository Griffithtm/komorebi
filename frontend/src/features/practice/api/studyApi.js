import { httpClient } from '../../../shared/api/httpClient.js'

export function readStudyPage(screen, signal) {
  return httpClient(screen === 'review' ? '/api/v1/study/review' : '/api/v1/study/progress', { signal })
}

export async function readItemMastery(id, signal) {
  if (typeof id !== 'string' || !/^[1-9][0-9]*$/.test(id))
    throw new TypeError('Mã mục học không hợp lệ.')

  const result = await httpClient('/api/v1/study/items/' + encodeURIComponent(id) + '/mastery', { signal })
  const due = result?.due_on
  const dateParts = typeof due === 'string' && /^(\d{4})-(\d{2})-(\d{2})$/.exec(due)
  const year = dateParts ? Number(dateParts[1]) : NaN
  const month = dateParts ? Number(dateParts[2]) : NaN
  const day = dateParts ? Number(dateParts[3]) : NaN
  const daysInMonth = month === 2
    ? (year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0) ? 29 : 28)
    : [4, 6, 9, 11].includes(month) ? 30 : 31
  const validDate = Boolean(dateParts) && month >= 1 && month <= 12 && day >= 1 && day <= daysInMonth
  if (!result || Array.isArray(result) || !Number.isInteger(result.mastery_level) ||
    result.mastery_level < 0 || result.mastery_level > 5 || !(due === null || validDate))
    throw new Error('Máy chủ trả mức thuộc không hợp lệ.')
  return result
}
