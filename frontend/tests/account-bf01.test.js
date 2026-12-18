import assert from 'node:assert/strict'
import test from 'node:test'
import { isPortalItemCurrent, parsePortalRoute } from '../src/app/portalRoutes.js'
import { cancelDeletion, getUnreadNotificationCount, login, loginGoogle, readAllNotifications, resendVerificationOtp, verifyEmailOtp } from '../src/features/account/api/accountApi.js'
import { createStaffAccount, deactivateAccount, getAdminAccountDetail } from '../src/features/account/api/adminApi.js'
import { collectAllPages } from '../src/features/account/model/csvExport.js'
import { buildCsvTextFromRows, groupCsvImportBatches, parseCsvContent } from '../src/features/account/model/csvImportHelpers.js'
import { getAllowedNotificationEvents, matchesNotificationSearch, safeNotificationLink } from '../src/features/account/model/notificationGuards.js'
import { buildAccountQueryParams, getDeletionCountdown, readInitialAccountFilters, summarizeSelection } from '../src/features/account/model/useAdminAccounts.js'
import { buildAdminDeepLink } from '../src/features/account/model/useAdminDashboard.js'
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

test('lọc thông báo theo vai trò, chặn nhảy sai vai trò và chuẩn hóa đường dẫn an toàn', () => {
  assert.equal(getAllowedNotificationEvents('admin').includes('APPLICATION_APPROVED'), true)
  assert.equal(getAllowedNotificationEvents('admin').includes('ASSIGNMENT_CREATED'), false)
  assert.equal(getAllowedNotificationEvents('learner').includes('CONTENT_TAKEN_DOWN'), false)

  assert.deepEqual(safeNotificationLink('/learner/classes/assignments', 'learner', false), {
    href: '/learner/classes/assignments',
    label: 'Mở nội dung',
    switchesRole: false,
  })
  assert.equal(safeNotificationLink('/teacher/classes/1', 'admin', false), null)
  assert.equal(safeNotificationLink('/learner/classes/1', 'content-manager', false), null)
  assert.deepEqual(safeNotificationLink('/teacher/classes/1', 'learner', true), {
    href: '/teacher/classes/1',
    label: 'Mở ở chế độ Giáo viên',
    switchesRole: true,
  })
  assert.equal(safeNotificationLink('javascript:alert(1)', 'learner', false), null)

  assert.equal(matchesNotificationSearch({ message: 'Đơn giáo viên đã được duyệt', event_type: 'APPLICATION_APPROVED' }, 'giao vien'), true)
  assert.equal(matchesNotificationSearch({ message: 'Bài tập mới', event_type: 'ASSIGNMENT_CREATED' }, 'quyen'), false)
})

test('Staging Import CSV parse, dựng lại CSV và gom đợt nhập từ audit_log', () => {
  const rows = parseCsvContent('\uFEFFfull_name,email,temporary_password\r\n"Nguyễn, An",an@komorebi.local,Komorebi123!\r\n')
  assert.equal(rows.length, 1)
  assert.equal(rows[0].full_name, 'Nguyễn, An')
  const rebuilt = buildCsvTextFromRows(rows)
  assert.match(rebuilt, /"Nguyễn, An",an@komorebi\.local,Komorebi123!/)
  assert.throws(() => parseCsvContent('name,email\na,b@test.local'))

  const batches = groupCsvImportBatches([
    { audit_log_id: '1', actor_id: '10', actor_name: 'Admin', action: 'CREATE_ACCOUNT', reason: 'Tạo tài khoản biên tập viên từ tệp CSV', created_at: '2026-12-17T10:15:01Z' },
    { audit_log_id: '2', actor_id: '10', actor_name: 'Admin', action: 'CREATE_ACCOUNT', reason: 'Tạo tài khoản biên tập viên từ tệp CSV', created_at: '2026-12-17T10:15:09Z' },
    { audit_log_id: '3', actor_id: '10', actor_name: 'Admin', action: 'UNLOCK', reason: 'Mở khóa', created_at: '2026-12-17T10:15:10Z' },
  ])
  assert.equal(batches.length, 1)
  assert.equal(batches[0].count, 2)
})

test('gom trang CSV nhiều trang, đếm ngược xóa 30 ngày và dựng deep-link Dashboard', async () => {
  const pages = {
    1: { items: [{ id: 1 }, { id: 2 }], total: 3 },
    2: { items: [{ id: 3 }], total: 3 },
  }
  const all = await collectAllPages(async (page) => pages[page], 2)
  assert.deepEqual(all, [{ id: 1 }, { id: 2 }, { id: 3 }])

  const now = Date.parse('2026-12-30T00:00:00Z')
  assert.equal(getDeletionCountdown('2026-12-02T00:00:00Z', now).urgent, true)
  assert.equal(getDeletionCountdown('2026-12-20T00:00:00Z', now).urgent, false)

  const url = buildAdminDeepLink((_, screen, role) => `/${role}/account/${screen}`, 'admin', { locked_only: true, status: '' })
  assert.equal(url, '/admin/account/admin?locked_only=true')
})

test('1 bộ lọc duy nhất map deep-link, tạo query và bỏ qua DELETED khi chọn hàng loạt', () => {
  assert.deepEqual(readInitialAccountFilters('?tab=locked'), {
    query: '', accountType: '', status: '', lockedOnly: true,
  })
  assert.deepEqual(readInitialAccountFilters('?tab=first-login'), {
    query: '', accountType: '', status: 'FIRST_LOGIN', lockedOnly: false,
  })
  assert.deepEqual(readInitialAccountFilters('?tab=pending-deletion'), {
    query: '', accountType: '', status: 'PENDING_DELETION', lockedOnly: false,
  })

  assert.deepEqual(buildAccountQueryParams({ query: 'an', status: 'FIRST_LOGIN', page: 2 }), {
    q: 'an', account_type: undefined, locked_only: undefined, status: 'ACTIVE', page: 1, page_size: 50,
  })
  assert.deepEqual(buildAccountQueryParams({ status: 'DELETED', page: 1 }), {
    q: undefined, account_type: undefined, locked_only: undefined, status: 'DELETED', page: 1, page_size: 10,
  })

  const futureLock = new Date(Date.now() + 600_000).toISOString()
  const items = [
    { user_id: '1', status: 'ACTIVE', locked_until: futureLock },
    { user_id: '2', status: 'INACTIVE', locked_until: null },
    { user_id: '3', status: 'DELETED', locked_until: null },
  ]
  const summary = summarizeSelection(items, new Set(['1', '2', '3']))
  assert.deepEqual(summary.selected.map((u) => u.user_id), ['1', '2'])
  assert.deepEqual(summary.unlockable.map((u) => u.user_id), ['1'])
  assert.deepEqual(summary.reactivatable.map((u) => u.user_id), ['2'])
  assert.deepEqual(summary.deactivatable.map((u) => u.user_id), ['1'])
})

test('getAdminAccountDetail xử lý đúng tài khoản trang 2+ và tài khoản DELETED ẩn danh', async (t) => {
  const originalFetch = globalThis.fetch
  t.after(() => { globalThis.fetch = originalFetch })
  const seenUrls = []

  globalThis.fetch = async (url) => {
    const path = String(url)
    seenUrls.push(path)
    if (path.includes('/api/v1/admin/accounts?')) {
      return jsonResponse(200, { items: [{ user_id: '99', email: 'page2@komorebi.test', full_name: 'Page 2' }], total: 1 })
    }
    if (path.includes('/api/v1/admin/audit-logs?')) {
      return jsonResponse(200, { items: [{ audit_log_id: 'a1', action: 'UNLOCK' }], total: 1 })
    }
    throw new Error('Unexpected ' + path)
  }

  const resPage2 = await getAdminAccountDetail('99', undefined, { user_id: '99', email: 'page2@komorebi.test' })
  assert.equal(resPage2.account.user_id, '99')
  assert.ok(seenUrls.some((u) => u.includes('q=page2%40komorebi.test')))

  seenUrls.length = 0
  const resDeleted = await getAdminAccountDetail('88', undefined, { user_id: '88', status: 'DELETED', email: null })
  assert.equal(resDeleted.account.status, 'DELETED')
  assert.equal(seenUrls.some((u) => u.includes('/api/v1/admin/accounts?')), false)
})

test('route /admin/account/import là màn hình riêng và tự highlight đúng mục trên sidebar', () => {
  const route = parsePortalRoute('/admin/account/import')
  assert.equal(route.permitted, true)
  assert.equal(route.screen, 'import')
  assert.equal(isPortalItemCurrent({ flow: 'account', screen: 'import' }, 'account', 'import'), true)
  assert.equal(isPortalItemCurrent({ flow: 'account', screen: 'admin' }, 'account', 'import'), false)
})
