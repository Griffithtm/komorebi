import { httpClient } from '../../../shared/api/httpClient.js'

const validId = (value) => typeof value === 'string' && /^[1-9][0-9]{0,18}$/.test(value)
const validOption = (value) => Number.isInteger(value) && value >= 1 && value <= 4
const nullableText = (value) => value === null || typeof value === 'string'
const validPoint = (point) => validId(point?.id) && typeof point.point_code === 'string' &&
  typeof point.title === 'string' && ['N5', 'N4'].includes(point.level) &&
  Number.isInteger(point.lesson_no) && point.lesson_no >= 1 && typeof point.reviewed === 'boolean'

export async function listPublishedGrammar({ level, status, signal }) {
  const query = new URLSearchParams({ level })
  if (status) query.set('status', status)
  const result = await httpClient('/api/v1/grammar?' + query, { signal })
  if (!Array.isArray(result?.items) || !result.items.every(validPoint))
    throw new Error('Máy chủ trả danh sách ngữ pháp không hợp lệ.')
  return result.items
}

export async function getPublishedGrammar({ id, signal }) {
  const detail = await httpClient('/api/v1/grammar/' + encodeURIComponent(id), { signal })
  if (!validPoint(detail) || detail.id !== id || !Number.isInteger(detail.version_no) || detail.version_no < 1 ||
    typeof detail.structure !== 'string' || typeof detail.explanation !== 'string' ||
    !['SELF', 'AI_ASSISTED', 'REFERENCE'].includes(detail.source) || !nullableText(detail.source_note) ||
    !Array.isArray(detail.examples) || detail.examples.some((example) => !validId(example?.id) ||
      typeof example.sentence_ja !== 'string' || !nullableText(example.meaning_vi) ||
      !['SELF', 'AI_ASSISTED', 'TATOEBA'].includes(example.source) || !nullableText(example.source_ref)))
    throw new Error('Máy chủ trả điểm ngữ pháp không hợp lệ.')
  return detail
}

export async function getGrammarExercises({ id, signal }) {
  const result = await httpClient('/api/v1/grammar/' + encodeURIComponent(id) + '/exercises', { signal })
  if (!Number.isInteger(result?.version_no) || result.version_no < 1 || result.version_no > 32767 ||
    !Array.isArray(result.questions) || new Set(result.questions.map((q) => q?.id)).size !== result.questions.length ||
    result.questions.some((q) => !validId(q?.id) || !['SINGLE_CHOICE', 'STAR_ORDER'].includes(q.type) ||
      typeof q.prompt !== 'string' || !Array.isArray(q.options) || q.options.length !== 4 ||
      new Set(q.options.map((option) => option?.option_no)).size !== 4 ||
      q.options.some((option) => !validOption(option?.option_no) || typeof option.content !== 'string')))
    throw new Error('Máy chủ trả bài tập ngữ pháp không hợp lệ.')
  return result
}

export async function submitGrammarExercises({ id, attempt, signal }) {
  const result = await httpClient('/api/v1/grammar/' + encodeURIComponent(id) + '/exercises/submit', {
    method: 'POST', signal, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(attempt),
  })
  const due = result?.due_on
  const validDate = typeof due === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(due) &&
    Number.isFinite(Date.parse(due)) && new Date(due).toISOString().slice(0, 10) === due
  if (!validId(result?.attempt_id) || typeof result.passed !== 'boolean' || ![0, 5].includes(result.xp_awarded) ||
    !Number.isInteger(result.mastery_level) || result.mastery_level < 0 || result.mastery_level > 5 ||
    !(due === null || validDate) || !Array.isArray(result.corrections) ||
    result.corrections.length !== attempt.answers.length ||
    new Set(result.corrections.map((c) => c?.question_id)).size !== result.corrections.length ||
    result.corrections.some((c) => !validId(c?.question_id) || !validOption(c.correct_option_no) ||
      !attempt.answers.some((answer) => answer.question_id === c.question_id) ||
      !(c.explanation === null || typeof c.explanation === 'string')))
    throw new Error('Máy chủ trả kết quả ngữ pháp không hợp lệ. Hãy thử gửi lại cùng lượt.')
  return result
}
