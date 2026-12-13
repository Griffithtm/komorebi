import { useState } from 'react'
import {
  demoPassword, finishDemoPasswordChange, isSampleEmail, normalizeEmail,
  openRecoveryChallenge, registerDemo, resetDemoPassword, restoreDemoAccount, setDemoSession,
  signInDemo, validPassword, verifyRecoveryCode,
} from './accountDemo.js'
import { dashboardHref } from './routes.js'

export function useAuthPreview(screen, role, href) {
  const [email, setEmail] = useState('')
  const [google, setGoogle] = useState(false)
  const [error, setError] = useState('')
  const [stage, setStage] = useState('email')
  const [challenge, setChallenge] = useState(null)
  const [pendingUser, setPendingUser] = useState(null)

  function moveToAccount(user, newAccount = false) {
    setDemoSession(user.id)
    if (newAccount) window.location.assign(href('account', 'onboarding', 'learner'))
    else if (user.firstLogin) window.location.assign(href('account', 'change-password', user.role))
    else window.location.assign(dashboardHref(href, user.role))
  }

  function requestCode() {
    const normalized = normalizeEmail(email)
    if (!isSampleEmail(normalized)) {
      setError('Nhập địa chỉ email mẫu có đuôi @komorebi.test.')
      return
    }
    setEmail(normalized)
    setChallenge(openRecoveryChallenge(challenge?.code))
    setError('')
    setStage('verify')
  }

  function submit(event) {
    event.preventDefault()
    setError('')
    const values = new FormData(event.currentTarget)
    const password = String(values.get('password') ?? '')
    const confirmation = values.get('confirmation')
    if (screen === 'register') {
      if (password !== confirmation) return setError('Mật khẩu nhập lại chưa khớp.')
      const result = registerDemo({ name: values.get('name'), email, password })
      if (result.error) return setError(result.error)
      moveToAccount(result.user, true)
    } else if (screen === 'login') {
      const result = signInDemo({ email, password, google })
      if (result.error) return setError(result.error)
      if (result.user.status === 'PENDING_DELETION') setPendingUser(result.user)
      else moveToAccount(result.user, result.newAccount)
    } else if (screen === 'change-password') {
      if (values.get('current-password') !== demoPassword) return setError('Mã dùng thử hiện tại chưa đúng.')
      if (!validPassword(password)) return setError('Mật khẩu cần ít nhất 8 ký tự, gồm chữ và số.')
      if (password !== confirmation) return setError('Mật khẩu nhập lại chưa khớp.')
      finishDemoPasswordChange(role)
      setStage('done')
    } else if (screen === 'recover') {
      if (stage === 'email') requestCode()
      else if (stage === 'verify') {
        const result = verifyRecoveryCode(challenge, values.get('otp'))
        setChallenge(result.challenge)
        if (result.error) setError(result.error)
        else setStage('password')
      } else if (stage === 'password') {
        if (!validPassword(password)) return setError('Mật khẩu cần ít nhất 8 ký tự, gồm chữ và số.')
        if (password !== confirmation) return setError('Mật khẩu nhập lại chưa khớp.')
        if (!challenge || Date.now() >= challenge.expiresAt) {
          setStage('verify')
          return setError('Mã đã hết hiệu lực. Hãy yêu cầu mã mới.')
        }
        resetDemoPassword(email)
        setChallenge(null)
        setStage('done')
      }
    }
  }

  function switchGoogle() {
    setGoogle((value) => !value)
    setError('')
  }

  function cancelPendingDeletion() {
    const result = restoreDemoAccount(pendingUser.id)
    if (result.error) setError(result.error)
    else moveToAccount(result.user)
  }

  function signOutPending() {
    setPendingUser(null)
    setDemoSession(null)
  }

  return {
    email, setEmail, google, switchGoogle, error, stage, challenge, requestCode, pendingUser,
    submit, cancelPendingDeletion, signOutPending,
  }
}
