const storageKey = 'komorebi.demo.account.v1'
const sessionKey = 'komorebi.demo.account.session'
const updateEvent = 'komorebi:demo-account-update'
const minute = 60 * 1000
const day = 24 * 60 * minute
const loginError = 'Không thể đăng nhập bằng thông tin này.'

export const roleLabels = {
  guest: 'Khách',
  learner: 'Học viên',
  teacher: 'Giáo viên',
  'content-manager': 'Biên tập viên',
  admin: 'Quản trị viên',
}

export const defaultProfile = {
  level: 'N5', goal: 10, furigana: true, hanViet: false,
  crossedGrid: true, strokeHints: true, audio: true,
}

export const demoPassword = 'Komorebi01'

const fixtureDate = '2026-12-09T08:00:00.000Z'
const samples = [
  { id: 'learner-1', email: 'learner@komorebi.test', name: 'Học viên mẫu', role: 'learner' },
  { id: 'teacher-1', email: 'teacher@komorebi.test', name: 'Giáo viên mẫu', role: 'teacher' },
  { id: 'editor-1', email: 'editor@komorebi.test', name: 'Biên tập viên mẫu', role: 'content-manager' },
  { id: 'admin-1', email: 'admin@komorebi.test', name: 'Quản trị viên mẫu', role: 'admin' },
  { id: 'admin-2', email: 'staff@komorebi.test', name: 'Quản trị viên trực', role: 'admin', firstLogin: true },
]
export const signInExamples = samples.slice(0, 4).map(({ email, role }) => ({ email, role }))

function newUser(input) {
  return {
    status: 'ACTIVE', verified: false, firstLogin: false, failed: 0,
    lockedUntil: 0, passwordRevoked: false, profile: { ...defaultProfile }, ...input,
  }
}

function freshState() {
  return {
    users: samples.map((sample) => newUser(sample)),
    notifications: [
      { id: 'welcome', audience: ['learner', 'teacher', 'content-manager', 'admin'], readBy: [], at: fixtureDate, message: 'Chào mừng bạn đến với Komorebi.' },
      { id: 'reminder', audience: ['learner'], readBy: [], at: fixtureDate, message: 'Bạn có thể xem các chữ cần ôn trong mục Học và luyện tập.' },
    ],
    feedback: [
      { id: 'feedback-1', subject: 'Chữ Nhật trên thiết bị nhỏ', body: 'Mình muốn xem nét chữ lớn hơn khi luyện viết.', role: 'learner', status: 'OPEN', at: fixtureDate },
    ],
    audit: [
      { id: 'audit-1', at: fixtureDate, actor: 'Quản trị viên mẫu', action: 'Tạo tài khoản', target: 'Quản trị viên trực', reason: 'Chuẩn bị tài khoản mẫu' },
    ],
  }
}

let fallback
let sessionFallback

export function readAccountDemo() {
  try {
    const raw = globalThis.localStorage?.getItem(storageKey)
    if (raw) {
      const state = JSON.parse(raw)
      if (state && ['users', 'notifications', 'feedback', 'audit'].every((key) => Array.isArray(state[key]))) return state
    }
  } catch {
    // Trình duyệt chặn lưu trữ vẫn có thể dùng bản demo trong tab.
  }
  return fallback ? structuredClone(fallback) : freshState()
}

export function mutateAccountDemo(change) {
  const state = readAccountDemo()
  const result = change(state)
  fallback = state
  try {
    globalThis.localStorage?.setItem(storageKey, JSON.stringify(state))
  } catch {
    // Không ghi đè cơ chế lưu trữ của trình duyệt.
  }
  globalThis.window?.dispatchEvent(new Event(updateEvent))
  return result
}

export function watchAccountDemo(listener) {
  const window = globalThis.window
  if (!window) return () => {}
  window.addEventListener(updateEvent, listener)
  window.addEventListener('storage', listener)
  return () => {
    window.removeEventListener(updateEvent, listener)
    window.removeEventListener('storage', listener)
  }
}

export function normalizeEmail(value) {
  return String(value ?? '').trim().toLowerCase()
}

export function isSampleEmail(email) {
  return /^[a-z0-9._%+-]+@komorebi\.test$/.test(email)
}

export function validPassword(password) {
  return typeof password === 'string' && password.length >= 8 && /\p{L}/u.test(password) && /[0-9]/.test(password)
}

function getSession() {
  try {
    return globalThis.sessionStorage?.getItem(sessionKey) ?? sessionFallback
  } catch {
    return sessionFallback
  }
}

export function setDemoSession(userId) {
  sessionFallback = userId
  try {
    if (userId) globalThis.sessionStorage?.setItem(sessionKey, userId)
    else globalThis.sessionStorage?.removeItem(sessionKey)
  } catch {
    // Demo dùng khóa phiên trong bộ nhớ khi không lưu được.
  }
}

export function userForRole(state, role) {
  const selected = state.users.find((user) => user.id === getSession())
  if (selected && (selected.role === role || (role === 'learner' && selected.role === 'teacher'))) return selected
  return state.users.find((user) => user.role === role)
}

export function registerDemo({ name, email, password }) {
  const normalized = normalizeEmail(email)
  const personName = String(name ?? '').trim()
  if (!personName || !isSampleEmail(normalized) || !validPassword(password)) {
    return { error: 'Nhập họ tên mẫu, email @komorebi.test và mật khẩu từ 8 ký tự có chữ, số.' }
  }
  return mutateAccountDemo((state) => {
    if (state.users.some((user) => user.email === normalized)) return { error: 'Email này đã được dùng trong bản mẫu.' }
    const user = newUser({ id: crypto.randomUUID(), name: personName, email: normalized, role: 'learner' })
    state.users.push(user)
    return { user }
  })
}

export function signInDemo({ email, password, google = false, now = Date.now() }) {
  const normalized = normalizeEmail(email)
  if (!isSampleEmail(normalized)) return { error: loginError }
  return mutateAccountDemo((state) => {
    let user = state.users.find((entry) => entry.email === normalized)
    if (!user && google) {
      user = newUser({
        id: crypto.randomUUID(), name: 'Học viên Google mẫu',
        email: normalized, role: 'learner', verified: true,
      })
      state.users.push(user)
      return { user, newAccount: true }
    }
    if (!user) return { error: loginError }
    if (user.lockedUntil > now) return { error: 'Bạn chưa thể đăng nhập. Hãy thử lại sau.' }
    if (!google && (password !== demoPassword || user.passwordRevoked)) {
      user.failed = (user.failed ?? 0) + 1
      if (user.failed >= 5) {
        user.lockedUntil = now + 15 * minute
        user.failed = 0
      }
      return { error: loginError }
    }
    if (user.status === 'INACTIVE' || user.status === 'DELETED') return { error: loginError }
    if (google && user.role !== 'learner' && user.role !== 'teacher') {
      return { error: 'Tài khoản nhân sự đăng nhập bằng email và mật khẩu.' }
    }
    if (google && !user.verified) {
      user.verified = true
      user.passwordRevoked = true
    }
    user.failed = 0
    user.lockedUntil = 0
    return { user }
  })
}

export function openRecoveryChallenge(previousCode, now = Date.now()) {
  const values = new Uint32Array(1)
  crypto.getRandomValues(values)
  let value = values[0] % 900000 + 100000
  if (String(value) === previousCode) value = value === 999999 ? 100000 : value + 1
  return { code: String(value), expiresAt: now + 10 * minute, failed: 0 }
}

export function verifyRecoveryCode(challenge, code, now = Date.now()) {
  if (!challenge || now >= challenge.expiresAt || challenge.failed >= 5) {
    return { error: 'Mã đã hết hiệu lực. Hãy yêu cầu mã mới.', challenge: null }
  }
  if (code === challenge.code) return { challenge }
  const next = { ...challenge, failed: challenge.failed + 1 }
  if (next.failed >= 5) return { error: 'Đã nhập sai 5 lần. Hãy yêu cầu mã mới.', challenge: null }
  return { error: 'Mã không đúng.', challenge: next }
}

export function resetDemoPassword(email) {
  mutateAccountDemo((state) => {
    const user = state.users.find((entry) => entry.email === normalizeEmail(email))
    if (user && user.status !== 'DELETED') {
      user.verified = true
      user.passwordRevoked = false
      user.failed = 0
      user.lockedUntil = 0
    }
  })
}

export function finishDemoPasswordChange(role) {
  mutateAccountDemo((state) => {
    const user = userForRole(state, role)
    if (user) user.firstLogin = false
  })
}

export function publishDemoNotice({ message, audience }) {
  if (!String(message ?? '').trim()) return
  const roles = Array.isArray(audience) ? audience : audience ? [audience] : Object.keys(roleLabels).filter((role) => role !== 'guest')
  mutateAccountDemo((state) => {
    state.notifications.unshift({ id: crypto.randomUUID(), message, audience: roles, readBy: [], at: new Date().toISOString() })
  })
}

export function appendAudit(state, action, target, reason) {
  state.audit.unshift({
    id: crypto.randomUUID(), at: new Date().toISOString(),
    actor: userForRole(state, 'admin')?.name ?? 'Quản trị viên mẫu', action, target, reason,
  })
}

export function recordDemoAudit({ action, target, reason }) {
  mutateAccountDemo((state) => appendAudit(state, action, target, reason))
}

export function confirmDeleteAccount(role, canDeleteTeacher) {
  return mutateAccountDemo((state) => {
    const user = userForRole(state, role)
    if (!user) return { error: 'Không tìm thấy tài khoản mẫu.' }
    if (user.role === 'admin' && state.users.filter((entry) => entry.role === 'admin' && entry.status === 'ACTIVE').length <= 1) {
      return { error: 'Cần giữ ít nhất một quản trị viên đang hoạt động.' }
    }
    if (user.role === 'teacher' && !canDeleteTeacher) return { error: 'Cần lưu trữ các lớp đang hoạt động trước khi xóa tài khoản.' }
    user.status = 'PENDING_DELETION'
    user.deleteAt = Date.now() + 30 * day
    return { user }
  })
}

export function restoreDemoAccount(userId) {
  return mutateAccountDemo((state) => {
    const user = state.users.find((entry) => entry.id === userId && entry.status === 'PENDING_DELETION')
    if (!user || user.deleteAt < Date.now()) return { error: 'Không còn có thể hủy yêu cầu xóa.' }
    user.status = 'ACTIVE'
    delete user.deleteAt
    return { user }
  })
}

export const formatDemoDate = (value) => value ? new Intl.DateTimeFormat('vi-VN', {
  dateStyle: 'short', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh',
}).format(new Date(value)) : '—'
