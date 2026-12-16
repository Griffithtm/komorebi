export const applicationStatus = {
  PENDING: 'Đang chờ duyệt', APPROVED: 'Đã duyệt', REJECTED: 'Từ chối',
  WITHDRAWN: 'Đã rút', SUSPENDED: 'Tạm ngưng',
}

export const assignmentKinds = {
  kana: 'Bộ kana', kanji: 'Bộ kanji', grammar: 'Bộ ngữ pháp', exam: 'Đề JLPT trong kho', generated: 'Đề sinh tự động',
}

export function formatDeadline(value) {
  return new Intl.DateTimeFormat('vi-VN', {
    dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh',
  }).format(new Date(value)) + ' (giờ Việt Nam)'
}

export function vietnamLocalToIso(value) {
  return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value) && Number.isFinite(Date.parse(value + '+07:00'))
    ? new Date(value + '+07:00').toISOString() : ''
}

export function toVietnamInput(value) {
  return new Date(Date.parse(value) + 7 * 3600 * 1000).toISOString().slice(0,16)
}

export const classSamples = {
  kana: 'Hiragana cơ bản · あ・い・う',
  kanji: 'Trường học · 学・校・本',
  grammar: 'Trợ từ cơ bản · は・が・を',
  exam: 'Đề rút gọn JLPT N5 · Đề mẫu',
  generated: 'Đề rút gọn · câu hỏi mẫu theo cấp',
}

export function assignmentPath(assignment, href, classId) {
  const isExam = ['exam', 'generated'].includes(assignment.kind)
  const screen = isExam ? 'catalog' : assignment.kind === 'grammar' ? 'grammar' : 'writing'
  return href(isExam ? 'exams' : 'practice', screen, 'learner') +
    '?' + new URLSearchParams({ class: classId, assignment: assignment.id })
}

export function assignmentStatusLabel(item, assignment, student) {
  const result = item.results[assignment.id]?.[student]
  if (result?.submittedAt) return result.late ? 'Nộp trễ' : 'Đã nộp'
  if (assignment.status === 'CLOSED') return 'Bỏ lỡ'
  return result?.startedAt ? 'Đang làm' : 'Chưa làm'
}

export function gradebookHref(href, assignment) {
  return href('classes', 'gradebook') + '?' + new URLSearchParams({ class: assignment.class_id, assignment: assignment.id })
}

export function assignmentItemHref(href, assignment, item) {
  if (!href || assignment.status !== 'OPEN' ||
    !['NOT_STARTED', 'IN_PROGRESS'].includes(assignment.submission_status)) return null
  if (assignment.type === 'GRAMMAR_SET') {
    return href('practice', 'grammar') + '?' + new URLSearchParams({ item: item.id, level: item.level })
  }
  if (['KANA_SET', 'KANJI_SET'].includes(assignment.type)) {
    return href('practice', 'writing') + '?' + new URLSearchParams({ item_id: item.id })
  }
  return null
}
