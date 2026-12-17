export const examSections = {
  PRACTICE: 'Luyện đề',
  VOCABULARY: 'Từ vựng',
  GRAMMAR_READING: 'Ngữ pháp và đọc hiểu',
  LISTENING: 'Nghe hiểu',
}

export const examModes = { PRACTICE: 'Luyện', MOCK: 'Thi thử' }
export const examStates = { IN_PROGRESS: 'Đang làm', SUBMITTED: 'Đã nộp', ABANDONED: 'Đã bỏ' }

export function attemptHref(href, id) {
  return href('exams', 'attempt') + '?' + new URLSearchParams({ attempt: id })
}

export function formatTimer(seconds) {
  const minutes = Math.floor(seconds / 60)
  const remaining = seconds % 60
  return String(minutes).padStart(2, '0') + ':' + String(remaining).padStart(2, '0')
}

export function examMediaUrl(key) {
  const base = import.meta.env?.VITE_EXAM_MEDIA_BASE_URL || '/bf04-audio'
  if (!key || !base) return null
  const segments = key.split('/')
  if (segments.some((segment) => !segment || segment === '.' || segment === '..')) return null
  try {
    const origin = window.location.origin
    const url = new URL(base, origin)
    if (url.protocol !== 'https:' && url.origin !== origin) return null
    if (url.username || url.password) return null
    url.pathname = url.pathname.replace(/\/$/, '') + '/' + segments.map(encodeURIComponent).join('/')
    return url.href
  } catch {
    return null
  }
}
