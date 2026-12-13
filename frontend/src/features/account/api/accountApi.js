import { httpClient } from '../../../shared/api/httpClient.js'

const api = '/api/v1'
const send = (path, method, value) => httpClient(api + path, value === undefined ? { method } : {
  method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(value),
})

export const login = (value) => send('/auth/login', 'POST', value)
export const register = (value) => send('/auth/register', 'POST', value)
export const logout = () => send('/auth/logout', 'POST')
export const getAccount = (signal) => httpClient(api + '/account/me', { signal })
export const updateAccount = (value) => send('/account/me', 'PATCH', value)
export const changePassword = (value) => send('/account/password', 'POST', value)
export const listNotifications = (signal) => httpClient(api + '/notifications', { signal })
export const readNotification = (id) => send('/notifications/' + encodeURIComponent(id) + '/read', 'PATCH')
export const requestPasswordReset = (email) => send('/auth/password-reset/request', 'POST', { email })
export const confirmPasswordReset = (value) => send('/auth/password-reset/confirm', 'POST', value)
