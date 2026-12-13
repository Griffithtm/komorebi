import { Button, Dialog, TextField } from '../../../shared/ui/index.js'
import { demoPassword, roleLabels, signInExamples } from '../model/accountDemo.js'
import { dashboardHref } from '../model/routes.js'
import { useAuthPreview } from '../model/useAuthPreview.js'
import styles from './AccountFlow.module.css'

export function AuthPage({ role, screen, href }) {
  const auth = useAuthPreview(screen, role, href)
  const login = screen === 'login'
  const register = screen === 'register'
  const recovery = screen === 'recover'
  const changePassword = screen === 'change-password'
  const needsEmail = login || register || (recovery && auth.stage === 'email')
  const needsNewPassword = register || changePassword || (recovery && auth.stage === 'password')
  const verifying = recovery && auth.stage === 'verify'

  if (auth.stage === 'done') {
    return (
      <section className={styles.panel} aria-label="Kết quả đổi mật khẩu">
        <p className={styles.success} role="status">Đã hoàn tất bước đổi mật khẩu của bản mẫu. Mã dùng thử vẫn là {demoPassword}.</p>
        <a href={recovery ? href('account', 'login', 'guest') : dashboardHref(href, role)}>
          {recovery ? 'Về đăng nhập' : 'Về trang tổng quan'}
        </a>
      </section>
    )
  }

  return (
    <section className={styles.panel} aria-label="Biểu mẫu tài khoản">
      {login && (
        <div className={styles.detail}>
          <p>Mã đăng nhập dùng thử là <strong>{demoPassword}</strong>. Chỉ dùng tài khoản mẫu.</p>
          {!auth.google && (
            <div className={styles.controls} role="group" aria-label="Chọn email dùng thử">
              {signInExamples.map(({ email, role: exampleRole }) => (
                <Button key={email} variant="secondary" onClick={() => auth.setEmail(email)}>{roleLabels[exampleRole]}</Button>
              ))}
            </div>
          )}
          {auth.google && <p>Đây là bản xem trước màn liên kết Google. Không mở Google và không thu thông tin Google.</p>}
        </div>
      )}
      {(register || recovery || changePassword) && (
        <p className={styles.meta}>
          {recovery ? 'Mã OTP hiển thị tại đây để tập thao tác. Bản mẫu không gửi email.'
            : 'Dùng thông tin giả. Mật khẩu nhập ở màn này không được lưu.'}
        </p>
      )}
      <form className={styles.form} key={screen + auth.stage + String(auth.google)} onSubmit={auth.submit}>
        {register && <TextField label="Họ tên mẫu" name="name" required maxLength={80} autoComplete="off" />}
        {needsEmail && (
          <TextField label={auth.google ? 'Email Google mẫu' : 'Email mẫu'} name="email" type="email"
            value={auth.email} onChange={(event) => auth.setEmail(event.target.value)} required
            hint="Ví dụ learner@komorebi.test." autoComplete="off" />
        )}
        {login && !auth.google && <TextField label="Mã đăng nhập thử" name="password" type="password" required autoComplete="off" />}
        {verifying && (
          <>
            <p role="status">{auth.challenge ? 'Mã mẫu: ' + auth.challenge.code + ' · Hiệu lực 10 phút.' : 'Cần yêu cầu mã mới.'}</p>
            <TextField label="Mã xác nhận" name="otp" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} required autoComplete="off" />
          </>
        )}
        {changePassword && <TextField label="Mã đăng nhập thử hiện tại" name="current-password" type="password" required autoComplete="off" />}
        {needsNewPassword && (
          <>
            <TextField label={register ? 'Mật khẩu mẫu' : 'Mật khẩu mới mẫu'} name="password" type="password" required
              minLength={8} autoComplete="new-password" hint="Từ 8 ký tự, gồm chữ và số." />
            <TextField label="Nhập lại mật khẩu" name="confirmation" type="password" required minLength={8} autoComplete="new-password" />
          </>
        )}
        {auth.error && <p className={styles.error} role="alert">{auth.error}</p>}
        <div className={styles.controls}>
          {(!verifying || auth.challenge) && (
            <Button type="submit">
              {login ? (auth.google ? 'Xem thử liên kết Google' : 'Đăng nhập dùng thử')
                : register ? 'Tạo tài khoản mẫu'
                  : recovery && auth.stage === 'email' ? 'Yêu cầu mã'
                    : verifying ? 'Xác nhận mã' : 'Hoàn tất đổi mật khẩu'}
            </Button>
          )}
          {verifying && <Button variant="secondary" onClick={auth.requestCode}>Yêu cầu mã mới</Button>}
          {login && <Button variant="secondary" onClick={auth.switchGoogle}>{auth.google ? 'Dùng email và mật khẩu' : 'Xem trước liên kết Google'}</Button>}
        </div>
      </form>
      {login && (
        <Dialog open={Boolean(auth.pendingUser)} onClose={auth.signOutPending} title="Tài khoản đang chờ xóa"
          description="Bạn có thể hủy yêu cầu xóa để tiếp tục dùng tài khoản mẫu.">
          <div className={styles.controls}>
            <Button variant="secondary" onClick={auth.signOutPending}>Quay lại đăng nhập</Button>
            <Button onClick={auth.cancelPendingDeletion}>Hủy yêu cầu xóa</Button>
          </div>
        </Dialog>
      )}
    </section>
  )
}
