import { useEffect, useState } from 'react'
import { changePassword, getAccount, listNotifications, login, logout, readNotification, register, updateAccount } from '../api/accountApi.js'
import { dashboardHref } from './routes.js'

export const liveScreens = ['login', 'register', 'profile', 'onboarding', 'change-password', 'notifications']
export const toggleSettings = [
  ['show_furigana', 'Hiện furigana'], ['show_han_viet', 'Hiện âm Hán-Việt'],
  ['show_stroke_hint', 'Bật gợi ý nét'], ['sound_enabled', 'Bật âm thanh'],
]

export const vietnamDate = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh' })

export function notificationPath(value) {
  return typeof value === 'string' && /^\/[A-Za-z0-9]/.test(value) && !/[\\\s]/.test(value) ? value : null
}

export function useLiveAccount(screen, href) {
  const needsAccount = screen === 'profile' || screen === 'onboarding'
  const [result, setResult] = useState(null)
  const [failure, setFailure] = useState(null)
  const [success, setSuccess] = useState('')
  const [pending, setPending] = useState(false)
  const [passwordVisible, setPasswordVisible] = useState(false)
  const [reload, setReload] = useState(0)

  useEffect(() => {
    const load = needsAccount ? getAccount : screen === 'notifications' ? listNotifications : null
    if (!load) return undefined
    const request = new AbortController()
    load(request.signal).then(setResult).catch((error) => {
      if (!request.signal.aborted) setFailure(error)
    })
    return () => request.abort()
  }, [needsAccount, reload, screen])

  function refresh() {
    setFailure(null)
    setResult(null)
    setReload((count) => count + 1)
  }

  function navigate(account, onboardingComplete = false) {
    const role = account.role.toLowerCase().replaceAll('_', '-')
    if (account.must_change_password) return globalThis.location.assign(href('account', 'change-password', role))
    if (role === 'learner' && !account.current_level && !onboardingComplete) {
      return globalThis.location.assign(href('account', 'onboarding', role))
    }
    return globalThis.location.assign(dashboardHref(href, role))
  }

  async function perform(action) {
    setPending(true)
    setFailure(null)
    setSuccess('')
    try {
      await action()
    } catch (error) {
      setFailure(error)
    } finally {
      setPending(false)
    }
  }

  function submit(event) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    const fields = Object.fromEntries(data)
    perform(async () => {
      if (screen === 'register') {
        await register(fields)
        globalThis.location.assign(href('account', 'login', 'guest') + '?registered=1')
      } else if (screen === 'login') {
        navigate(await login(fields))
      } else if (screen === 'change-password') {
        const account = await changePassword(fields)
        form.reset()
        setSuccess('Đã đổi mật khẩu.')
        if (!result) setResult(account)
      } else {
        const account = await updateAccount({
          full_name: fields.full_name, current_level: fields.current_level || null,
          daily_goal: Number(fields.daily_goal), writing_grid: fields.writing_grid,
          ...Object.fromEntries(toggleSettings.map(([key]) => [key, data.has(key)])),
        })
        setResult(account)
        setSuccess('Đã lưu cài đặt.')
        if (screen === 'onboarding') navigate(account, true)
      }
    })
  }

  return {
    result, failure, success, pending, passwordVisible, submit, refresh, navigate,
    togglePassword: () => setPasswordVisible((visible) => !visible),
    closeSession: () => perform(async () => {
      await logout()
      globalThis.location.assign(href(null, null, 'guest'))
    }),
    markRead: (id) => perform(async () => {
      await readNotification(id)
      setResult(await listNotifications())
      setSuccess('Đã đánh dấu đã đọc.')
    }),
  }
}
