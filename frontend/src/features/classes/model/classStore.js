const KEY = 'komorebi-preview-classes-v1'
const DAY = 24 * 60 * 60 * 1000
const dateFromNow = (days) => new Date(Date.now() + days * DAY).toISOString()
const makeId = () => globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36)

function sampleState() {
  return {
    applications: [{
      id: 'application-sample',
      name: 'Học viên mẫu',
      experience: 'Từng hỗ trợ câu lạc bộ tiếng Nhật trong một học kỳ.',
      certification: 'JLPT N2 (mẫu)',
      specialty: 'Kana và luyện thi N5',
      region: 'Hà Nội',
      contact: 'sensei@example.test',
      status: 'PENDING',
      reason: '',
    }],
    teacherStatus: 'APPROVED',
    classes: [
      {
        id: 'n5-evening', name: 'N5 · Lớp buổi tối', level: 'N5', code: 'N5JP26', status: 'ACTIVE',
        enrollment: 'ACTIVE', dropped: false,
        assignments: [
          { id: 'write-n5', title: 'Luyện viết hiragana', kind: 'kana', dueAt: dateFromNow(4), status: 'OPEN' },
          { id: 'mock-n5', title: 'Thi thử N5 rút gọn', kind: 'exam', dueAt: dateFromNow(7), status: 'OPEN' },
          { id: 'grammar-n5', title: 'Ôn trợ từ cơ bản', kind: 'grammar', dueAt: dateFromNow(3), status: 'OPEN' },
          { id: 'kanji-n5', title: 'Ôn kanji chủ đề trường học', kind: 'kanji', dueAt: dateFromNow(1), status: 'CLOSED' },
        ],
        results: {
          'write-n5': { peer: { score: 3, total: 3, late: false, submittedAt: dateFromNow(-1) } },
        },
        notes: {},
      },
      {
        id: 'n4-weekend', name: 'N4 · Lớp cuối tuần', level: 'N4', code: 'N4JP26', status: 'ACTIVE',
        enrollment: 'NONE', dropped: false, assignments: [], results: {}, notes: {},
      },
    ],
  }
}

let current
const subscribers = new Set()

export function readClassPreview() {
  if (!current) {
    try {
      current = JSON.parse(globalThis.localStorage?.getItem(KEY)) ?? sampleState()
    } catch {
      current = sampleState()
    }
  }
  return current
}

export function subscribeClasses(callback) {
  subscribers.add(callback)
  return () => subscribers.delete(callback)
}

function save(next) {
  current = next
  try {
    globalThis.localStorage?.setItem(KEY, JSON.stringify(next))
  } catch {
    // Bản xem trước vẫn dùng được trong bộ nhớ khi trình duyệt chặn storage.
  }
  for (const callback of subscribers) callback()
}

function patchClass(id, change) {
  const state = readClassPreview()
  save({ ...state, classes: state.classes.map((item) => item.id === id ? change(item) : item) })
}

export function validFutureDate(date, now = Date.now()) {
  return typeof date === 'string' && Number.isFinite(Date.parse(date)) && Date.parse(date) > now
}

export function joinClassError(item) {
  if (!item) return 'Không tìm thấy lớp với mã này.'
  if (item.status !== 'ACTIVE') return 'Lớp này đã lưu trữ.'
  if (item.enrollment === 'BLOCKED') return 'Tài khoản mẫu đang bị chặn khỏi lớp.'
  if (item.enrollment === 'ACTIVE') return 'Bạn đã ở trong lớp này.'
  if ((item.memberCount ?? 1) >= 50) return 'Lớp đã đủ 50 học viên.'
  return ''
}

export function newClass({ name, level }) {
  const id = makeId()
  const state = readClassPreview()
  const existing = new Set(state.classes.map((item) => item.code))
  save({ ...state, classes: [...state.classes, {
    id, name, level, code: nextCode(existing), status: 'ACTIVE', enrollment: 'NONE',
    dropped: false, assignments: [], results: {}, notes: {},
  }] })
  return id
}

function nextCode(existing) {
  let code
  do {
    code = Math.random().toString(36).slice(2, 8).toUpperCase().padEnd(6, '0')
  } while (existing.has(code))
  return code
}

export function editClass(id, changes) {
  patchClass(id, (item) => ({ ...item, ...changes }))
}

export function rotateCode(id) {
  const code = nextCode(new Set(readClassPreview().classes.map((item) => item.code)))
  editClass(id, { code })
  return code
}

export function setEnrollment(id, enrollment) {
  patchClass(id, (item) => ({
    ...item,
    enrollment,
    dropped: enrollment === 'ACTIVE' ? false : enrollment === 'NONE' || enrollment === 'BLOCKED' ? true : item.dropped,
  }))
}

export function setClassStatus(id, status) {
  patchClass(id, (item) => ({
    ...item,
    status,
    assignments: status === 'ARCHIVED' ? item.assignments.map((assignment) => ({ ...assignment, status: 'CLOSED' })) : item.assignments,
  }))
}

export function addAssignment(id, draft) {
  patchClass(id, (item) => ({
    ...item,
    assignments: [...item.assignments, { ...draft, id: makeId(), status: 'OPEN' }],
  }))
}

export function editAssignment(classId, assignmentId, changes) {
  patchClass(classId, (item) => ({
    ...item,
    assignments: item.assignments.map((entry) => entry.id === assignmentId ? { ...entry, ...changes } : entry),
  }))
}

export function findPreviewAssignment(classId, assignmentId) {
  const classroom = readClassPreview().classes.find(({ id }) => id === classId)
  const assignment = classroom?.assignments.find(({ id }) => id === assignmentId)
  if (!assignment || classroom.enrollment !== 'ACTIVE' || classroom.status !== 'ACTIVE' || assignment.status !== 'OPEN') return null
  return { ...assignment, classId }
}

export function recordAssignmentCompletion(assignment, result) {
  const open = findPreviewAssignment(assignment.classId, assignment.id)
  if (!open) return false
  const entry = readClassPreview().classes.find(({ id }) => id === assignment.classId)
  if (entry.results[assignment.id]?.learner?.submittedAt) return false
  const submittedAt = new Date().toISOString()
  const score = Number.isFinite(result?.score) ? result.score : null
  const total = Number.isFinite(result?.total) ? result.total : null
  patchClass(assignment.classId, (item) => ({
    ...item,
    results: { ...item.results, [assignment.id]: { ...item.results[assignment.id], learner: {
      score, total, submittedAt, late: Date.parse(submittedAt) > Date.parse(open.dueAt),
    } } },
  }))
  return true
}

export function recordAssignmentStart(assignment) {
  const currentAssignment = findPreviewAssignment(assignment.classId, assignment.id)
  if (!currentAssignment) return
  patchClass(assignment.classId, (item) => {
    const currentResult = item.results[assignment.id]?.learner
    if (currentResult) return item
    return { ...item, results: { ...item.results, [assignment.id]: {
      ...item.results[assignment.id], learner: { startedAt: new Date().toISOString() },
    } } }
  })
}

export function getTeacherRequests() {
  return readClassPreview().applications
}

export function setTeacherDecision(id, decision, reason) {
  const state = readClassPreview()
  const entry = state.applications.find((item) => item.id === id)
  if (!entry || entry.status !== 'PENDING' || !['APPROVED', 'REJECTED'].includes(decision)) return false
  if (decision === 'REJECTED' && !reason?.trim()) return false
  save({ ...state,
    applications: state.applications.map((item) => item.id === id ? { ...item, status: decision, reason: reason ?? '' } : item),
  })
  return true
}

export function addApplication(details) {
  const state = readClassPreview()
  const latest = state.applications.at(-1)
  if (latest && ['PENDING', 'APPROVED', 'SUSPENDED'].includes(latest.status)) return false
  save({ ...state, applications: [...state.applications, { ...details, id: makeId(), status: 'PENDING', reason: '' }] })
  return true
}

export function withdrawApplication(id) {
  const state = readClassPreview()
  save({ ...state, applications: state.applications.map((item) => item.id === id && item.status === 'PENDING' ? { ...item, status: 'WITHDRAWN' } : item) })
}

export function suspendTeacher(reason) {
  const state = readClassPreview()
  save({ ...state,
    teacherStatus: 'SUSPENDED', suspensionReason: reason,
    applications: state.applications.map((item) => item.status === 'APPROVED' ? { ...item, status: 'SUSPENDED', reason } : item),
    classes: state.classes.map((item) => ({
      ...item, status: 'ARCHIVED',
      assignments: item.assignments.map((assignment) => ({ ...assignment, status: 'CLOSED' })),
    })),
  })
}

export function restoreTeacher() {
  const state = readClassPreview()
  save({ ...state, teacherStatus: 'APPROVED', suspensionReason: '',
    applications: state.applications.map((item) => item.status === 'SUSPENDED' ? { ...item, status: 'APPROVED', reason: '' } : item),
  })
}

export function noteForStudent(classId, assignmentId, student, note) {
  patchClass(classId, (item) => ({ ...item, notes: { ...item.notes, [assignmentId + ':' + student]: note } }))
}

export function csvFields(values) {
  return values.map((value) => {
    const text = String(value ?? '')
    const guarded = /^[=+\-@\t\r\n]/.test(text.trimStart()) ? "'" + text : text
    return '"' + guarded.replaceAll('"', '""') + '"'
  }).join(',')
}
