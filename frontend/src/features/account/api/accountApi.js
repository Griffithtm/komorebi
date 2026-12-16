import { httpClient } from '../../../shared/api/httpClient.js'

const api = '/api/v1'

const send = (path, method, value) => httpClient(api + path, value === undefined ? { method } : {
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(value),
})

export function buildQuery(params = {}) {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '' && value !== false) search.set(key, String(value))
  }
  const query = search.toString()
  return query ? '?' + query : ''
}

export const login = (value) => send('/auth/session', 'POST', value)

export const loginGoogle = (google_credential) => send('/auth/session', 'POST', { google_credential })

export const register = (value) => send('/accounts', 'POST', value)

export const verifyEmailOtp = (email, otp) => send('/accounts', 'PATCH', { email, otp })

export const resendVerificationOtp = (email) => send('/accounts', 'PATCH', { email, resend: true })

export const logout = () => send('/auth/session', 'DELETE')

export const getAccount = (signal) => httpClient(api + '/account/me', { signal })

export const updateAccount = (value) => send('/account/me', 'PATCH', value)

export function uploadAvatar(file) {
  const form = new FormData()
  form.append('file', file)
  return httpClient(api + '/account/me/avatar', { method: 'POST', body: form })
}

export const deleteAvatar = () => send('/account/me', 'PATCH', { avatar_key: null })

export const changePassword = (value) => send('/account/me', 'PATCH', value)

export const requestDeletion = () => send('/account/me', 'DELETE')

export const cancelDeletion = (credentials) => login({ ...credentials, cancel_deletion: true })

export const exportAccountData = () => httpClient(api + '/account/me?view=FULL')

export async function listNotifications(params = {}, signal) {
  const actualSignal = params instanceof AbortSignal ? params : signal
  const query = params instanceof AbortSignal ? {} : params
  const data = await httpClient(api + '/notifications' + buildQuery(query), { signal: actualSignal })
  return Array.isArray(data) ? data : (data?.items ?? [])
}

export async function getUnreadNotificationCount(signal) {
  const data = await httpClient(api + '/notifications?limit=0', { signal })
  return typeof data === 'number' ? data : (data?.unread_count ?? 0)
}

export const readNotification = (notification_id) => send('/notifications', 'PATCH', { notification_id })

export const readAllNotifications = () => send('/notifications', 'PATCH', { all: true })

export const requestPasswordReset = (email) => send('/auth/password-reset', 'POST', { email })

export const confirmPasswordReset = (value) => send('/auth/password-reset', 'PATCH', value)
