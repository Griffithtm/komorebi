import { httpClient } from '../../../shared/api/httpClient.js'

const nonnegative = (value) => Number.isInteger(value) && value >= 0
const id = (value) => typeof value === 'string' && /^[1-9][0-9]*$/.test(value)
const date = (value) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value

export async function readStudyPage(screen, signal, cursor) {
  const review = screen === 'review'
  const query = review && cursor ? '?' + new URLSearchParams({ cursor }) : ''
  const result = await httpClient((review ? '/api/v1/study/review' : '/api/v1/study/progress') + query, { signal })
  const valid = review ? Array.isArray(result?.items) && result.items.length <= 100 &&
    (result.next_cursor === null || typeof result.next_cursor === 'string' && result.next_cursor.length > 0 && result.next_cursor.length <= 256) &&
    result.items.every((item) => id(item?.item_id) && ['KANA', 'KANJI', 'WORD', 'GRAMMAR'].includes(item.item_type) &&
      typeof item.item_text === 'string' && ['INTRO', 'N5', 'N4'].includes(item.level_code) &&
      nonnegative(item.mastery_level) && item.mastery_level <= 5 && date(item.due_on) &&
      (item.item_type === 'KANA' ? ['HIRAGANA', 'KATAKANA'].includes(item.script) : item.script === null)) :
    date(result?.today) && ['daily_goal', 'passed_today', 'due_count', 'total_xp', 'learner_level', 'current_streak', 'best_streak']
      .every((key) => nonnegative(result[key])) && Array.isArray(result.scopes) && result.scopes.every((scope) =>
      ['LEVEL', 'TOPIC', 'KANA_TABLE'].includes(scope?.scope_type) && typeof scope.scope_key === 'string' &&
      ['item_count', 'mastered_count', 'percent'].every((key) => nonnegative(scope[key])) && scope.percent <= 100)
  if (!valid) throw new Error(review ? 'Máy chủ trả hàng ôn không hợp lệ.' : 'Máy chủ trả tiến độ không hợp lệ.')
  return result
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
