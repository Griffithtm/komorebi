import assert from 'node:assert/strict'
import test from 'node:test'
import { cancelDeletion, getUnreadNotificationCount, login, loginGoogle, readAllNotifications, resendVerificationOtp, verifyEmailOtp } from '../src/features/account/api/accountApi.js'
import { createStaffAccount, deactivateAccount } from '../src/features/account/api/adminApi.js'
import { notificationPath } from '../src/features/account/model/useLiveAccount.js'
import { listTeacherApplicationsForReview } from '../src/features/classes/api/teacherApplicationsApi.js'

function jsonResponse(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

test('chặn vô hiệu hóa Admin cuối (BR-09) và email trùng (BR-01) qua hợp đồng API thật', async (t) => {
  const originalFetch = globalThis.fetch
  t.after(() => { globalThis.fetch = originalFetch })

  globalThis.fetch = async (url, init) => {
    const path = String(url)
    if (path.endsWith('/api/v1/admin/accounts/101') && init?.method === 'PATCH') {
      return jsonResponse(409, { error_code: 'LAST_ACTIVE_ADMIN', message: 'Admin cuối', request_id: 'r1' })
    }
    if (path.endsWith('/api/v1/admin/accounts') && init?.method === 'POST') {
      return jsonResponse(409, { error_code: 'EMAIL_ALREADY_REGISTERED', message: 'Email trùng', request_id: 'r2' })
    }
    throw new Error('Unexpected ' + path)
  }

  await assert.rejects(() => deactivateAccount('101', 'test'), { status: 409, error_code: 'LAST_ACTIVE_ADMIN' })
  await assert.rejects(() => createStaffAccount({ full_name: 'Dup', email: 'admin@komorebi.test', account_type: 'ADMIN' }), {
    status: 409,
    error_code: 'EMAIL_ALREADY_REGISTERED',
  })
})

test('tài khoản chờ xóa gửi kèm thông tin xác thực khi hủy xóa (BR-10) và chặn nhân sự đăng nhập Google (BR-08)', async (t) => {
  const originalFetch = globalThis.fetch
  t.after(() => { globalThis.fetch = originalFetch })
  const bodies = []

  globalThis.fetch = async (url, init) => {
    const payload = JSON.parse(init.body)
    bodies.push(payload)
    if (payload.google_credential) {
      return jsonResponse(403, { error_code: 'GOOGLE_LOGIN_FORBIDDEN', message: 'Chỉ mật khẩu', request_id: 'r3' })
    }
    if (!payload.cancel_deletion) {
      return jsonResponse(409, {
        error_code: 'ACCOUNT_PENDING_DELETION',
        message: 'Chờ xóa',
        request_id: 'r4',
        deletion_requested_at: '2026-12-01T02:00:00Z',
      })
    }
    return jsonResponse(200, { user_id: '10', email: payload.email, role: 'LEARNER' })
  }

  await assert.rejects(() => login({ email: 'pending@komorebi.test', password: 'Password1' }), {
    status: 409,
    error_code: 'ACCOUNT_PENDING_DELETION',
  })
  const restored = await cancelDeletion({ email: 'pending@komorebi.test', password: 'Password1' })
  assert.equal(restored.user_id, '10')
  assert.deepEqual(bodies[1], { email: 'pending@komorebi.test', password: 'Password1', cancel_deletion: true })

  await assert.rejects(() => loginGoogle('staff-jwt'), { status: 403, error_code: 'GOOGLE_LOGIN_FORBIDDEN' })
})

test('đọc tất cả thông báo (FR-809) và lọc status=ALL đơn giáo viên (FR-702)', async (t) => {
  const originalFetch = globalThis.fetch
  t.after(() => { globalThis.fetch = originalFetch })
  let unread = 3
  const seenUrls = []

  globalThis.fetch = async (url, init) => {
    const path = String(url)
    seenUrls.push(path)
    if (path.endsWith('/api/v1/notifications?limit=0')) return jsonResponse(200, { items: [], unread_count: unread })
    if (path.endsWith('/api/v1/notifications') && init?.method === 'PATCH') {
      unread = 0
      return jsonResponse(200, { unread_count: 0 })
    }
    if (path.endsWith('/api/v1/admin/teacher-applications?status=ALL')) {
      return jsonResponse(200, { items: [{ id: '1', status: 'REJECTED' }], pending_count: 0 })
    }
    throw new Error('Unexpected ' + path)
  }

  assert.equal(await getUnreadNotificationCount(), 3)
  await readAllNotifications()
  assert.equal(await getUnreadNotificationCount(), 0)

  const allApps = await listTeacherApplicationsForReview({ status: 'ALL' })
  assert.equal(allApps.length, 1)
  assert.ok(seenUrls.some((u) => u.endsWith('/api/v1/admin/teacher-applications?status=ALL')))
})

test('chặn open-redirect và javascript URI trong link_path thông báo (TC-BF01-41)', () => {
  assert.equal(notificationPath('/learner/classes/assignments'), '/learner/classes/assignments')
  assert.equal(notificationPath('https://evil.example/phish'), null)
  assert.equal(notificationPath('//evil.example/phish'), null)
  assert.equal(notificationPath('javascript:alert(1)'), null)
  assert.equal(notificationPath('/bad\\path'), null)
})

test('xác minh email đăng ký bằng OTP 6 số và gửi lại mã qua PATCH /api/v1/accounts', async (t) => {
  const originalFetch = globalThis.fetch
  t.after(() => { globalThis.fetch = originalFetch })
  const calls = []

  globalThis.fetch = async (url, init) => {
    calls.push({ url: String(url), method: init?.method, body: JSON.parse(init.body) })
    return jsonResponse(200, { verified: true })
  }

  await verifyEmailOtp('learner@komorebi.test', '123456')
  await resendVerificationOtp('learner@komorebi.test')

  assert.deepEqual(calls[0], { url: '/api/v1/accounts', method: 'PATCH', body: { email: 'learner@komorebi.test', otp: '123456' } })
  assert.deepEqual(calls[1], { url: '/api/v1/accounts', method: 'PATCH', body: { email: 'learner@komorebi.test', resend: true } })
})
