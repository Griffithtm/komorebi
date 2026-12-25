import { useEffect, useRef, useState } from 'react'
import { Button, Dialog, TextField } from '../../../shared/ui/index.js'
import { formatVietnamDateTime } from '../../../shared/lib/formatDate.js'
import { OtpCountdown, PasswordChecklist } from './AccountHelpers.jsx'
import styles from './AccountFlow.module.css'

export function AccessPage({ screen, model, href }) {
  const creating = screen === 'register'
  const query = new URLSearchParams(globalThis.location.search)
  const registered = !creating && query.has('registered')
  const verified = !creating && query.has('verified')
  const expired = !creating && query.has('expired')
  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID
  const googleButtonRef = useRef(null)
  const [regPassword, setRegPassword] = useState('')
  const [otpResendTick, setOtpResendTick] = useState(0)

  useEffect(() => {
    if (!googleClientId || !googleButtonRef.current) return undefined
    let cancelled = false
    function renderGoogle() {
      const gsi = globalThis.google?.accounts?.id
      if (cancelled || !gsi || !googleButtonRef.current) return false
      googleButtonRef.current.innerHTML = ''
      gsi.initialize({
        client_id: googleClientId,
        callback: (res) => { if (res?.credential) model.signInGoogle(res.credential) },
      })
      gsi.renderButton(googleButtonRef.current, {
        type: 'standard',
        theme: 'outline',
        size: 'large',
        text: creating ? 'signup_with' : 'continue_with',
        width: 360,
        locale: 'vi',
      })
      return true
    }
    if (renderGoogle()) return () => { cancelled = true }
    const timer = globalThis.setInterval(() => { if (renderGoogle()) globalThis.clearInterval(timer) }, 200)
    return () => { cancelled = true; globalThis.clearInterval(timer) }
  }, [googleClientId, creating])

  return (
    <div className={styles.accessLayout}>
      <section className={styles.accessSide} aria-labelledby="access-title">
        <div className={creating ? styles.accessContent : styles.accessContent + ' ' + styles.accessLogin}>
          <header className={styles.accessHeading}>
            <h1 id="access-title">
              {model.verificationEmail ? 'Xác nhận email' : creating ? 'Tạo tài khoản' : 'Chào bạn trở lại'}
            </h1>
            <p>
              {model.verificationEmail
                ? `Nhập mã OTP 6 số đã gửi tới ${model.verificationEmail} để kích hoạt tài khoản.`
                : creating ? 'Bắt đầu học tiếng Nhật N5–N4 theo nhịp của bạn.'
                  : 'Đăng nhập để tiếp tục bài học và ôn những mục đến hạn.'}
            </p>
          </header>
          {registered && <p role="status" className={styles.success}>Tạo tài khoản thành công. Hãy đăng nhập để bắt đầu.</p>}
          {verified && <p role="status" className={styles.success}>Xác nhận email thành công. Hãy đăng nhập để bắt đầu.</p>}
          {expired && <p role="alert" className={styles.error}>Phiên đăng nhập đã hết hạn hoặc tài khoản đã bị vô hiệu hóa. Vui lòng đăng nhập lại.</p>}
          {model.verificationEmail ? (
            <form className={styles.form} onSubmit={model.submitEmailOtp}>
              {model.success && <p role="status" className={styles.success}>{model.success}</p>}
              {model.failure && <p role="alert" className={styles.error}>{model.failure.message}</p>}
              <OtpCountdown resetKey={`${model.verificationEmail}-${otpResendTick}`} />
              <TextField name="otp" label="Mã xác nhận 6 số (OTP)" inputMode="numeric" pattern="[0-9]{6}"
                minLength={6} maxLength={6} autoComplete="one-time-code"
                hint="Kiểm tra cả thư mục Spam nếu chưa thấy." required />
              <Button className={styles.accessSubmit} type="submit" disabled={model.pending}>Xác nhận tài khoản</Button>
              <div className={styles.controls}>
                <Button type="button" variant="secondary" disabled={model.pending || model.otpCooldown > 0}
                  onClick={() => { setOtpResendTick((n) => n + 1); model.resendEmailOtp() }}>
                  {model.otpCooldown > 0 ? `Gửi lại mã sau ${model.otpCooldown}s` : 'Gửi lại mã OTP'}
                </Button>
                <Button type="button" variant="text" disabled={model.pending} onClick={model.dismissVerification}>Quay lại</Button>
              </div>
            </form>
          ) : (
            <form className={styles.form} onSubmit={model.submit}>
              {creating && <TextField name="full_name" label="Họ và tên" autoComplete="name" maxLength={100} required />}
              <TextField name="email" label="Email" type="email" autoComplete="email" maxLength={254} required />
              <div className={styles.passwordField}>
                <div className={styles.passwordLabel}>
                  <label htmlFor="access-password">Mật khẩu</label>
                  {!creating && <a href={href('account', 'recover')}>Quên mật khẩu?</a>}
                </div>
                <div className={styles.passwordControl}>
                  <input id="access-password" name="password" type={model.passwordVisible ? 'text' : 'password'}
                    aria-describedby={creating ? 'access-password-hint' : undefined}
                    autoComplete={creating ? 'new-password' : 'current-password'}
                    minLength={creating ? 8 : undefined} maxLength={72}
                    value={creating ? regPassword : undefined}
                    onChange={creating ? (event) => setRegPassword(event.currentTarget.value) : undefined} required />
                  <button className={styles.passwordToggle} type="button" aria-controls="access-password"
                    onClick={model.togglePassword}>{model.passwordVisible ? 'Ẩn' : 'Hiện'}</button>
                </div>
                {creating && <PasswordChecklist value={regPassword} />}
              </div>
              {model.failure && <p role="alert" className={styles.error}>{model.failure.message}</p>}
              <Button className={styles.accessSubmit} type="submit" disabled={model.pending}>
                {creating ? 'Tạo tài khoản' : 'Đăng nhập'}
              </Button>
              <div className={styles.divider} aria-hidden="true"><span>hoặc</span></div>
              {googleClientId
                ? <div ref={googleButtonRef} className={styles.accessSubmit} aria-label="Đăng nhập với Google" />
                : <Button className={styles.accessSubmit} type="button" variant="secondary"
                  disabled={model.pending} onClick={() => model.signInGoogle(null)}>
                  {creating ? 'Đăng ký bằng Google' : 'Tiếp tục với Google'}
                </Button>}
            </form>
          )}
          <p className={styles.accessSwitch}>
            {creating ? 'Bạn đã có tài khoản?' : 'Bạn chưa có tài khoản?'}{' '}
            <a href={href('account', creating ? 'login' : 'register')}>{creating ? 'Đăng nhập' : 'Đăng ký'}</a>
          </p>
        </div>
      </section>
      <aside className={styles.studySide} aria-labelledby="study-title">
        <div className={styles.studyContent}>
          <figure className={styles.preview}>
            <div className={styles.paper}><span lang="ja">日</span></div>
            <figcaption>
              <span className={styles.level}>Kanji · N5</span>
              <span lang="ja" className={styles.reading}>にち · ひ</span>
              <span>Ngày, mặt trời</span>
            </figcaption>
          </figure>
          <h2 id="study-title">Từ nét đầu tiên<br />đến JLPT</h2>
          <p>Luyện viết kana và kanji, ôn đúng lúc và theo dõi tiến độ qua từng chặng học.</p>
        </div>
      </aside>
      <Dialog open={Boolean(model.pendingDeletion)} onClose={model.dismissPendingDeletion}
        title="Tài khoản đang chờ xóa"
        description={model.pendingDeletion
          ? `Yêu cầu xóa được gửi lúc ${formatVietnamDateTime(model.pendingDeletion.requestedAt)}. Bạn có thể hủy yêu cầu xóa trong 30 ngày để tiếp tục sử dụng.`
          : ''}>
        <div className={styles.controls}>
          <Button type="button" variant="secondary" onClick={model.dismissPendingDeletion} disabled={model.pending}>Quay lại đăng nhập</Button>
          <Button type="button" onClick={model.restorePendingAccount} disabled={model.pending}>Hủy yêu cầu xóa</Button>
        </div>
      </Dialog>
    </div>
  )
}
