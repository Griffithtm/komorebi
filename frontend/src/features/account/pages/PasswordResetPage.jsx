import { useState } from 'react'
import { Button, TextField } from '../../../shared/ui/index.js'
import { usePasswordReset } from '../model/usePasswordReset.js'
import { OtpCountdown, PasswordChecklist } from './AccountHelpers.jsx'
import styles from './AccountFlow.module.css'

export function PasswordResetPage({ href }) {
  const model = usePasswordReset()
  const [newPassword, setNewPassword] = useState('')
  const [resendCount, setResendCount] = useState(0)
  const login = href('account', 'login', 'guest')
  const verification = Boolean(model.email)

  return <div className={styles.flow}>
    <header className={styles.heading}>
      <h1>{verification ? 'Đặt lại mật khẩu' : 'Tìm lại lối vào'}</h1>
      {!model.complete && <p>{verification ? 'Xác nhận mã và chọn mật khẩu mới.' : 'Nhập email để yêu cầu mã khôi phục.'}</p>}
    </header>
    <section className={styles.panel}>
      {model.complete ? (
        <p className={styles.success} role="status">Mật khẩu đã được đặt lại.</p>
      ) : verification ? (
        <>
          <div className={styles.resetProgress}>
            <label htmlFor="recovery-progress">Khôi phục tài khoản <span>1/2</span></label>
            <progress id="recovery-progress" value={1} max={2} />
          </div>
          <p className={styles.success} role="status">
            {model.message || 'Nếu tài khoản phù hợp, mã khôi phục sẽ được gửi.'}
          </p>
          <OtpCountdown resetKey={`${model.email}-${resendCount}`} />
          <form className={styles.form} onSubmit={model.confirm} key={model.email}>
            <TextField label="Mã xác nhận" name="otp" inputMode="numeric" autoComplete="one-time-code"
              pattern="[0-9]{6}" maxLength={6} required />
            <TextField label="Mật khẩu mới" name="new_password" type="password" minLength={8}
              autoComplete="new-password" maxLength={72} value={newPassword}
              onChange={(event) => setNewPassword(event.currentTarget.value)} required />
            <PasswordChecklist value={newPassword} />
            {model.error && <p className={styles.error} role="alert">{model.error}</p>}
            <div><Button type="submit" disabled={model.pending}>Đặt lại mật khẩu</Button></div>
          </form>
        </>
      ) : (
        <form className={styles.form} onSubmit={model.send}>
          <TextField label="Email" name="email" type="email" autoComplete="email" maxLength={254} required />
          {model.error && <p className={styles.error} role="alert">{model.error}</p>}
          <div><Button type="submit" disabled={model.pending}>Gửi mã xác nhận</Button></div>
        </form>
      )}
      <hr className={styles.divider} />
      {verification && !model.complete ? (
        <form className={styles.controls} onSubmit={(event) => { setResendCount((n) => n + 1); model.send(event) }}>
          <input type="hidden" name="email" value={model.email} />
          <Button variant="text" type="submit" disabled={model.pending || model.cooldown > 0}>
            {model.cooldown > 0 ? `Gửi lại mã sau ${model.cooldown}s` : 'Gửi mã mới'}
          </Button>
          <a href={href('account', 'recover', 'guest')}>Dùng email khác</a>
        </form>
      ) : (
        <div><a href={login}>{model.complete ? 'Đăng nhập bằng mật khẩu mới' : 'Quay lại đăng nhập'}</a></div>
      )}
    </section>
  </div>
}
