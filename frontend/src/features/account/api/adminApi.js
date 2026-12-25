import { httpClient } from '../../../shared/api/httpClient.js'
import { buildQuery } from './accountApi.js'

const api = '/api/v1/admin'

const send = (path, method, value) => httpClient(api + path, value === undefined ? { method } : {
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(value),
})

export const getAdminDashboard = (days = 7, signal) =>
  httpClient(api + '/dashboard' + buildQuery({ days }), { signal })

export const listAdminAccounts = (params = {}, signal) =>
  httpClient(api + '/accounts' + buildQuery(params), { signal })

export async function getAdminAccountDetail(userId, signal, knownAccount = null) {
  const logsPromise = listAuditLogs({ target_user_id: userId, page: 1, page_size: 10 }, signal)
  if (knownAccount && !knownAccount.email) {
    const logs = await logsPromise
    return { account: knownAccount, recent_audit_logs: logs.items }
  }
  const listParams = knownAccount?.email
    ? { q: knownAccount.email, page: 1, page_size: 20 }
    : { page: 1, page_size: 50 }
  const [{ items }, logs] = await Promise.all([listAdminAccounts(listParams, signal), logsPromise])
  const account = items.find((u) => u.user_id === userId) ?? knownAccount
  if (!account) {
    throw Object.assign(new Error('Không tìm thấy tài khoản yêu cầu.'), { status: 404, error_code: 'ACCOUNT_NOT_FOUND' })
  }
  return { account, recent_audit_logs: logs.items }
}

export const createStaffAccount = (payload) => send('/accounts', 'POST', payload)

export function importContentManagersCsv(file, dryRun = false) {
  const form = new FormData()
  form.append('file', file)
  return httpClient(api + '/accounts/import' + (dryRun ? '?dry_run=true' : ''), { method: 'POST', body: form })
}

export const deactivateAccount = (userId, reason) =>
  send('/accounts/' + encodeURIComponent(userId), 'PATCH', { status: 'INACTIVE', reason })

export const reactivateAccount = (userId, reason) =>
  send('/accounts/' + encodeURIComponent(userId), 'PATCH', { status: 'ACTIVE', reason })

export const unlockAccount = (userId, reason) =>
  send('/accounts/' + encodeURIComponent(userId), 'PATCH', { unlock: true, reason })

export const listAuditLogs = (params = {}, signal) =>
  httpClient(api + '/audit-logs' + buildQuery(params), { signal })

export async function getAuditLogDetail(id, signal) {
  const { items } = await listAuditLogs({ page: 1, page_size: 50 }, signal)
  return items.find((l) => l.audit_log_id === id) ?? null
}
