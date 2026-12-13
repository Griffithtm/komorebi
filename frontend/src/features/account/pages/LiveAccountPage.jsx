import { AsyncState, Badge, Button, Select, TextField } from '../../../shared/ui/index.js'
import { notificationPath, toggleSettings, useLiveAccount, vietnamDate } from '../model/useLiveAccount.js'
import styles from './AccountFlow.module.css'

function Credentials({ screen, model, href }) {
  const creating = screen === 'register'
  const changing = screen === 'change-password'
  return <section className={styles.panel}>
    {screen === 'login' && new URLSearchParams(globalThis.location.search).has('registered') &&
      <p role="status" className={styles.success}>Tạo tài khoản thành công. Hãy đăng nhập để bắt đầu.</p>}
    <form className={styles.form} onSubmit={model.submit}>
      {creating && <TextField name="full_name" label="Họ và tên" autoComplete="name" maxLength={100} required />}
      {!changing && <TextField name="email" label="Email" type="email" autoComplete="email" maxLength={254} required />}
      <TextField name={changing ? 'current_password' : 'password'} label={changing ? 'Mật khẩu hiện tại' : 'Mật khẩu'}
        type="password" autoComplete={creating ? 'new-password' : 'current-password'} minLength={creating ? 8 : undefined} maxLength={72} required />
      {changing && <TextField name="new_password" label="Mật khẩu mới" type="password"
        autoComplete="new-password" minLength={8} maxLength={72} required />}
      {(creating || changing) && <p className={styles.meta}>Từ 8 ký tự, có cả chữ và số. Tối đa 72 byte UTF-8.</p>}
      <div className={styles.controls}>
        <Button type="submit" disabled={model.pending}>{creating ? 'Tạo tài khoản' : changing ? 'Đổi mật khẩu' : 'Đăng nhập'}</Button>
        {changing && model.result && <Button type="button" variant="secondary" onClick={() => model.navigate(model.result)}>Tiếp tục</Button>}
        {changing && <Button type="button" variant="text" onClick={model.closeSession} disabled={model.pending}>Đăng xuất</Button>}
        {creating && <a href={href('account', 'login')}>Đã có tài khoản</a>}
        {screen === 'login' && <a href={href('account', 'recover')}>Quên mật khẩu</a>}
      </div>
    </form>
  </section>
}

function Settings({ account, model, href, screen }) {
  if (account.must_change_password) return <AsyncState state="forbidden" title="Bạn cần đổi mật khẩu"
    action={<a href={href('account', 'change-password')}>Đổi mật khẩu</a>} />
  return <section className={styles.panel}>
    <div className={styles.controls}>
      <p>{account.email}</p><Badge>{account.email_verified ? 'Đã xác minh email' : 'Chưa xác minh email'}</Badge>
    </div>
    <form className={styles.form} onSubmit={model.submit}>
      <TextField name="full_name" label="Họ và tên" defaultValue={account.full_name} maxLength={100} required />
      <div className={styles.fields}>
        <Select name="current_level" label="Cấp đang học" defaultValue={account.current_level ?? ''} required={screen === 'onboarding'}>
          <option value="">Chọn cấp độ</option><option value="INTRO">Nhập môn</option><option value="N5">N5</option><option value="N4">N4</option>
        </Select>
        <TextField name="daily_goal" label="Mục tiêu mỗi ngày" type="number" min={1} max={20} defaultValue={account.daily_goal} required />
        <Select name="writing_grid" label="Kiểu lưới viết" defaultValue={account.writing_grid}>
          <option value="CROSS">Có đường chữ thập</option><option value="PLAIN">Lưới trống</option>
        </Select>
      </div>
      {toggleSettings.map(([key, label]) => (
        <label key={key} className={styles.option}><input type="checkbox" name={key} defaultChecked={account[key]} />{label}</label>
      ))}
      <div className={styles.controls}><Button type="submit" disabled={model.pending}>Lưu cài đặt</Button>
        <Button type="button" variant="secondary" onClick={model.closeSession} disabled={model.pending}>Đăng xuất</Button></div>
    </form>
  </section>
}

function Notices({ model }) {
  if (!model.result.length) return <AsyncState state="empty" title="Bạn chưa có thông báo" />
  return <ul className={styles.list}>
    {model.result.map((note) => <li key={note.notification_id} className={styles.listItem}>
      <p>{note.message}</p>
      <p className={styles.meta}>{vietnamDate.format(new Date(note.created_at))}</p>
      <div className={styles.controls}>
        {notificationPath(note.link_path) && <a href={notificationPath(note.link_path)}>Mở liên kết</a>}
        {note.read_at ? <Badge>Đã đọc</Badge> : <Button variant="secondary" disabled={model.pending}
          onClick={() => model.markRead(note.notification_id)}>Đánh dấu đã đọc</Button>}
      </div>
    </li>)}
  </ul>
}

export function LiveAccountPage({ screen, href }) {
  const model = useLiveAccount(screen, href)
  const credentials = ['login', 'register', 'change-password'].includes(screen)
  const loginLink = <a href={href('account', 'login', 'guest')}>Đăng nhập</a>
  if (screen !== 'login' && model.failure?.status === 401) {
    return <AsyncState state="forbidden" title="Vui lòng đăng nhập" action={loginLink} />
  }
  if (!credentials && !model.result) {
    return model.failure ? <AsyncState state="error" description={model.failure.message}
      action={<Button variant="secondary" onClick={model.refresh}>Thử lại</Button>} /> : <AsyncState state="loading" />
  }
  return <>
    {credentials ? <Credentials screen={screen} model={model} href={href} />
      : screen === 'notifications' ? <Notices model={model} />
      : <Settings account={model.result} model={model} screen={screen} href={href} />}
    {model.success && <p role="status" className={styles.success}>{model.success}</p>}
    {model.failure && <p role="alert" className={styles.error}>{model.failure.message}</p>}
  </>
}
