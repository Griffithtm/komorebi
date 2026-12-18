const knownRoles = new Set(['guest', 'learner', 'teacher', 'content-manager', 'admin'])

export const notificationEventsByRole = {
  learner: [
    'APPLICATION_APPROVED', 'APPLICATION_REJECTED',
    'ASSIGNMENT_CREATED', 'ASSIGNMENT_DUE_SOON', 'ASSIGNED_EXAM_TAKEN_DOWN',
    'REMOVED_FROM_CLASS', 'REPORT_HANDLED',
  ],
  teacher: [
    'APPLICATION_APPROVED', 'APPLICATION_REJECTED', 'TEACHER_SUSPENDED', 'TEACHER_RESTORED',
    'ASSIGNMENT_CREATED', 'ASSIGNMENT_DUE_SOON', 'ASSIGNED_EXAM_TAKEN_DOWN',
    'REMOVED_FROM_CLASS', 'REPORT_HANDLED',
  ],
  'content-manager': ['CONTENT_TAKEN_DOWN', 'CONTENT_RESTORED', 'REPORT_HANDLED'],
  admin: ['APPLICATION_APPROVED', 'APPLICATION_REJECTED', 'REPORT_HANDLED', 'CONTENT_TAKEN_DOWN', 'CONTENT_RESTORED'],
}

export function notificationPath(value) {
  return typeof value === 'string' && /^\/[A-Za-z0-9]/.test(value) && !/[\\\s]/.test(value) ? value : null
}

export function getAllowedNotificationEvents(role, fallbackKeys = []) {
  return notificationEventsByRole[role] ?? fallbackKeys
}

// Chặn thông báo trỏ sang vai trò khác làm nhảy giao diện hoặc văng 403 ngoài ý muốn
export function safeNotificationLink(linkPath, currentRole, isTeacher = false) {
  const clean = notificationPath(linkPath)
  if (!clean) return null

  const first = clean.split('/').filter(Boolean)[0]
  if (first === currentRole) {
    return { href: clean, label: 'Mở nội dung', switchesRole: false }
  }
  if (first === 'account' && currentRole && currentRole !== 'guest') {
    return { href: `/${currentRole}${clean}`, label: 'Mở nội dung', switchesRole: false }
  }
  if (first === 'teacher' && currentRole === 'learner' && isTeacher) {
    return { href: clean, label: 'Mở ở chế độ Giáo viên', switchesRole: true }
  }
  if (first === 'learner' && currentRole === 'teacher') {
    return { href: clean, label: 'Mở ở chế độ Học viên', switchesRole: true }
  }
  if (!knownRoles.has(first) && currentRole && currentRole !== 'guest') {
    return { href: `/${currentRole}${clean}`, label: 'Mở nội dung', switchesRole: false }
  }
  return null
}

function normalizeText(value) {
  return String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
}

export function matchesNotificationSearch(note, query, labels = {}) {
  const needle = normalizeText(query).trim()
  if (!needle) return true
  const hay = normalizeText(`${note?.message ?? ''} ${labels[note?.event_type] ?? note?.event_type ?? ''}`)
  return hay.includes(needle)
}
