import { useEffect, useState } from 'react'
import styles from './AccountFlow.module.css'

const encoder = new TextEncoder()

export function PasswordChecklist({ value = '' }) {
  const bytes = encoder.encode(value).length
  const rules = [
    ['len', value.length >= 8, 'Ít nhất 8 ký tự'],
    ['letter', /\p{L}/u.test(value), 'Có ít nhất 1 chữ cái'],
    ['digit', /\d/.test(value), 'Có ít nhất 1 chữ số'],
    ['bytes', bytes > 0 && bytes <= 72, `Tối đa 72 byte UTF-8 (${bytes}/72)`],
  ]
  return (
    <ul className={styles.checklist} aria-label="Tiêu chí mật khẩu">
      {rules.map(([key, ok, label]) => (
        <li key={key} className={ok ? styles.checkPass : styles.checkPending}>
          {ok ? '✓' : '○'} {label}
        </li>
      ))}
    </ul>
  )
}

export function OtpCountdown({ resetKey, seconds = 600 }) {
  const [left, setLeft] = useState(seconds)
  useEffect(() => {
    setLeft(seconds)
    const timer = globalThis.setInterval(() => {
      setLeft((prev) => (prev > 0 ? prev - 1 : 0))
    }, 1000)
    return () => globalThis.clearInterval(timer)
  }, [resetKey, seconds])

  const mins = String(Math.floor(left / 60)).padStart(2, '0')
  const secs = String(left % 60).padStart(2, '0')
  return (
    <p className={styles.countdown} role="status" aria-live="off">
      {left > 0
        ? `Mã OTP còn hiệu lực: ${mins}:${secs}`
        : 'Mã OTP đã hết hạn 10 phút. Vui lòng bấm gửi lại mã mới.'}
    </p>
  )
}
