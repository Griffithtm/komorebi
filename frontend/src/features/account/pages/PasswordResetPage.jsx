import { Button, TextField } from '../../../shared/ui/index.js'
import { usePasswordReset } from '../model/usePasswordReset.js'
import styles from './AccountFlow.module.css'

export function PasswordResetPage({ href }) {
  const model = usePasswordReset()
  if (model.complete) return <section className={styles.panel}>
    <p role="status">Mật khẩu đã được đặt lại.</p>
    <a href={href('account', 'login', 'guest')}>Đăng nhập bằng mật khẩu mới</a>
  </section>

  return <section className={styles.panel}>
    <form className={styles.form} onSubmit={model.send}>
      <TextField label="Email" name="email" type="email" autoComplete="email" defaultValue={model.email} maxLength={254} required />
      <div><Button type="submit" variant={model.email ? 'secondary' : 'primary'} disabled={model.pending}>
        {model.email ? 'Gửi mã mới' : 'Gửi mã xác nhận'}
      </Button></div>
    </form>
    {model.message && <p className={styles.success} role="status">{model.message}</p>}
    {model.email && <form className={styles.form} onSubmit={model.confirm} key={model.email}>
      <TextField label="Mã xác nhận" name="otp" inputMode="numeric" autoComplete="one-time-code"
        pattern="[0-9]{6}" maxLength={6} required />
      <TextField label="Mật khẩu mới" name="new_password" type="password" minLength={8}
        autoComplete="new-password" maxLength={72} required />
      <div><Button type="submit" disabled={model.pending}>Đặt lại mật khẩu</Button></div>
    </form>}
    {model.error && <p className={styles.error} role="alert">{model.error}</p>}
  </section>
}
