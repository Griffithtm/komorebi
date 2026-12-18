import { useEffect, useState } from 'react'
import {
  cancelDeletion, changePassword, deleteAvatar, exportAccountData, getAccount,
  login, loginGoogle, logout, register, requestDeletion, resendVerificationOtp,
  updateAccount, uploadAvatar, verifyEmailOtp,
} from '../api/accountApi.js'
import { useOtpCooldown } from './otpCooldown.js'
import { dashboardHref } from './routes.js'

export { notificationPath } from './notificationGuards.js'

export const liveScreens = ['login', 'register', 'profile', 'onboarding', 'change-password']

export const toggleSettings = [
  ['show_furigana', 'Hiện furigana'],
  ['show_han_viet', 'Hiện âm Hán-Việt'],
  ['show_stroke_hint', 'Bật gợi ý nét'],
]

const MAX_AVATAR_BYTES = 2 * 1024 * 1024
const ALLOWED_AVATAR_TYPES = ['image/jpeg', 'image/png']

export function useLiveAccount(screen, href) {
  const needsAccount = screen === 'profile' || screen === 'onboarding' || screen === 'change-password'
  const [result, setResult] = useState(null)
  const [failure, setFailure] = useState(null)
  const [success, setSuccess] = useState('')
  const [pending, setPending] = useState(false)
  const [passwordVisible, setPasswordVisible] = useState(false)
  const [reload, setReload] = useState(0)
  const [pendingDeletion, setPendingDeletion] = useState(null)
  const [verificationEmail, setVerificationEmail] = useState('')
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false)
  const [avatarError, setAvatarError] = useState('')
  const [jsonPreview, setJsonPreview] = useState(null)
  const otpCooldown = useOtpCooldown('verify', verificationEmail)

  useEffect(() => {
    if (!needsAccount) return undefined
    const request = new AbortController()
    getAccount(request.signal).then(setResult).catch((error) => {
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
    const role = (account.role ?? account.account_type ?? 'LEARNER').toLowerCase().replaceAll('_', '-')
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
      if (error?.error_code === 'ACCOUNT_PENDING_DELETION') {
        setPendingDeletion({
          credentials: error.credentials ?? null,
          requestedAt: error.deletion_requested_at ?? new Date().toISOString(),
          message: error.message,
        })
      } else if (error?.error_code === 'EMAIL_NOT_VERIFIED' && error.verificationEmail) {
        setVerificationEmail(error.verificationEmail)
        setFailure(error)
      } else {
        setFailure(error)
      }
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
        const res = await register(fields)
        if (res?.email_verification_required) {
          setVerificationEmail(fields.email)
          otpCooldown.trigger(60, fields.email)
          setSuccess(res.message || 'Kiểm tra email để lấy mã xác nhận 6 số.')
        } else {
          globalThis.location.assign(href('account', 'login', 'guest') + '?registered=1')
        }
      } else if (screen === 'login') {
        try {
          navigate(await login(fields))
        } catch (error) {
          if (error?.error_code === 'ACCOUNT_PENDING_DELETION') {
            error.credentials = { email: fields.email, password: fields.password }
          } else if (error?.error_code === 'EMAIL_NOT_VERIFIED') {
            error.verificationEmail = fields.email
          }
          throw error
        }
      } else if (screen === 'change-password') {
        const wasForced = Boolean(result?.must_change_password)
        const payload = result?.has_password === false
          ? { new_password: fields.new_password }
          : { current_password: fields.current_password, new_password: fields.new_password }
        const account = await changePassword(payload)
        form.reset()
        setResult(account)
        globalThis.dispatchEvent?.(new Event('komorebi:account-updated'))
        setSuccess(result?.has_password === false ? 'Đã thiết lập mật khẩu cho tài khoản.' : 'Đã đổi mật khẩu.')
        if (wasForced && !account.must_change_password) navigate(account)
      } else {
        const hasStudyFields = 'daily_goal' in fields
        const payload = hasStudyFields ? {
          full_name: fields.full_name,
          current_level: fields.current_level || null,
          daily_goal: Number(fields.daily_goal),
          writing_grid: fields.writing_grid,
          sound_enabled: true,
          ...Object.fromEntries(toggleSettings.map(([key]) => [key, data.has(key)])),
        } : { full_name: fields.full_name }
        const account = await updateAccount(payload)
        setResult(account)
        globalThis.dispatchEvent?.(new Event('komorebi:account-updated'))
        setSuccess(hasStudyFields ? 'Đã lưu cài đặt.' : 'Đã cập nhật hồ sơ.')
        if (screen === 'onboarding') navigate(account, true)
      }
    })
  }

  function signInGoogle(credential) {
    if (!credential) {
      setFailure({ message: 'Chưa nhận được mã xác thực từ Google. Hãy thử bấm lại nút Google.' })
      return
    }
    return perform(async () => {
      try {
        const account = await loginGoogle(credential)
        navigate(account)
      } catch (error) {
        if (error?.error_code === 'ACCOUNT_PENDING_DELETION') {
          error.credentials = { google_credential: credential }
        }
        throw error
      }
    })
  }

  function submitEmailOtp(event) {
    event.preventDefault()
    const otp = String(new FormData(event.currentTarget).get('otp') ?? '').trim()
    return perform(async () => {
      await verifyEmailOtp(verificationEmail, otp)
      globalThis.location.assign(href('account', 'login', 'guest') + '?verified=1')
    })
  }

  function resendEmailOtp() {
    return perform(async () => {
      const res = await resendVerificationOtp(verificationEmail)
      otpCooldown.trigger(60, verificationEmail)
      setSuccess(res?.message || 'Đã gửi lại mã xác nhận 6 số vào email của bạn.')
    })
  }

  function restorePendingAccount() {
    return perform(async () => {
      const account = await cancelDeletion(pendingDeletion?.credentials)
      setPendingDeletion(null)
      navigate(account)
    })
  }

  function selectAvatar(event) {
    const file = event.currentTarget.files?.[0]
    event.currentTarget.value = ''
    setAvatarError('')
    if (!file) return
    if (!ALLOWED_AVATAR_TYPES.includes(file.type) || file.size > MAX_AVATAR_BYTES) {
      setAvatarError('Ảnh đại diện phải là JPG hoặc PNG và không vượt quá 2 MB.')
      return
    }
    perform(async () => {
      const updated = await uploadAvatar(file)
      setResult(updated)
      globalThis.dispatchEvent?.(new Event('komorebi:account-updated'))
      setSuccess('Đã cập nhật ảnh đại diện.')
    })
  }

  function removeAvatar() {
    setAvatarError('')
    return perform(async () => {
      const updated = await deleteAvatar()
      setResult(updated)
      globalThis.dispatchEvent?.(new Event('komorebi:account-updated'))
      setSuccess('Đã xóa ảnh đại diện.')
    })
  }

  function exportJson() {
    return perform(async () => {
      const data = jsonPreview ?? await exportAccountData()
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = 'komorebi-account-data.json'
      anchor.click()
      URL.revokeObjectURL(url)
      setSuccess('Đã tải tệp dữ liệu cá nhân (JSON).')
    })
  }

  function openJsonPreview() {
    return perform(async () => {
      const data = await exportAccountData()
      setJsonPreview(data)
    })
  }

  function resetStudyDefaults() {
    if (!result) return
    return perform(async () => {
      const account = await updateAccount({
        full_name: result.full_name,
        current_level: result.current_level || null,
        daily_goal: 5,
        writing_grid: 'CROSS',
        sound_enabled: true,
        show_furigana: true,
        show_han_viet: true,
        show_stroke_hint: true,
      })
      setResult(account)
      globalThis.dispatchEvent?.(new Event('komorebi:account-updated'))
      setSuccess('Đã đặt lại cài đặt học về mặc định.')
    })
  }

  function confirmDeletion() {
    return perform(async () => {
      await requestDeletion()
      await logout()
      setConfirmDeleteOpen(false)
      globalThis.location.assign(href('account', 'login', 'guest'))
    })
  }

  return {
    result, failure, success, pending, passwordVisible, pendingDeletion,
    verificationEmail, otpCooldown: otpCooldown.remaining, confirmDeleteOpen, avatarError, jsonPreview,
    submit, submitEmailOtp, resendEmailOtp, refresh, navigate, signInGoogle, restorePendingAccount,
    selectAvatar, removeAvatar, exportJson, openJsonPreview, resetStudyDefaults, confirmDeletion,
    closeJsonPreview: () => setJsonPreview(null),
    dismissVerification: () => { setVerificationEmail(''); setFailure(null); setSuccess('') },
    dismissPendingDeletion: () => setPendingDeletion(null),
    openDeleteDialog: () => setConfirmDeleteOpen(true),
    closeDeleteDialog: () => setConfirmDeleteOpen(false),
    togglePassword: () => setPasswordVisible((visible) => !visible),
    closeSession: () => perform(async () => {
      await logout()
      globalThis.location.assign(href(null, null, 'guest'))
    }),
  }
}
