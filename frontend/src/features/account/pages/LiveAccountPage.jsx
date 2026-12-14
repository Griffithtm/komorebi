import { AsyncState, Badge, Button, Select, TextField } from '../../../shared/ui/index.js'
import { notificationPath, toggleSettings, useLiveAccount, vietnamDate } from '../model/useLiveAccount.js'
import styles from './AccountFlow.module.css'

function AccessPage({ screen, model, href }) {
  const creating = screen === 'register'
  const registered = !creating && new URLSearchParams(globalThis.location.search).has('registered')
  return <div className={styles.accessLayout}>
    <section className={styles.accessSide} aria-labelledby="access-title">
      <div className={creating ? styles.accessContent : styles.accessContent + ' ' + styles.accessLogin}>
        <header className={styles.accessHeading}>
          <h1 id="access-title">{creating ? 'Tạo tài khoản' : 'Chào bạn trở lại'}</h1>
          <p>{creating ? 'Bắt đầu học tiếng Nhật N5–N4 theo nhịp của bạn.'
            : 'Đăng nhập để tiếp tục bài học và ôn những mục đến hạn.'}</p>
        </header>
        {registered && <p role="status" className={styles.success}>Tạo tài khoản thành công. Hãy đăng nhập để bắt đầu.</p>}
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
                minLength={creating ? 8 : undefined} maxLength={72} required />
              <button className={styles.passwordToggle} type="button" aria-controls="access-password"
                onClick={model.togglePassword}>{model.passwordVisible ? 'Ẩn' : 'Hiện'}</button>
            </div>
            {creating && <p id="access-password-hint" className={styles.meta}>Từ 8 ký tự, có cả chữ và số. Tối đa 72 byte UTF-8.</p>}
          </div>
          {model.failure && <p role="alert" className={styles.error}>{model.failure.message}</p>}
          <Button className={styles.accessSubmit} type="submit" disabled={model.pending}>
            {creating ? 'Tạo tài khoản' : 'Đăng nhập'}
          </Button>
        </form>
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
  </div>
}

function ChangePassword({ model }) {
  return <section className={styles.panel}>
    <form className={styles.form} onSubmit={model.submit}>
      <TextField name="current_password" label="Mật khẩu hiện tại" type="password" autoComplete="current-password"
        maxLength={72} required />
      <TextField name="new_password" label="Mật khẩu mới" type="password" autoComplete="new-password"
        minLength={8} maxLength={72} hint="Từ 8 ký tự, có cả chữ và số. Tối đa 72 byte UTF-8." required />
      <div className={styles.controls}>
        <Button type="submit" disabled={model.pending}>Đổi mật khẩu</Button>
        {model.result && <Button type="button" variant="secondary" onClick={() => model.navigate(model.result)}>Tiếp tục</Button>}
        <Button type="button" variant="text" onClick={model.closeSession} disabled={model.pending}>Đăng xuất</Button>
      </div>
    </form>
  </section>
}

function Settings({ account, model, href, screen }) {
  if (account.must_change_password) return <AsyncState state="forbidden" title="Bạn cần đổi mật khẩu"
    action={<a href={href('account', 'change-password')}>Đổi mật khẩu</a>} />
  const onboarding = screen === 'onboarding'
  return <>
    {!onboarding && <section className={styles.panel}>
      <h2>Thông tin tài khoản</h2>
      <p><strong>{account.full_name}</strong> · {account.email}</p>
      <div><Badge>{account.email_verified ? 'Email đã xác minh' : 'Email chưa xác minh'}</Badge></div>
    </section>}
    <section className={styles.panel}>
      {!onboarding && <h2>Tùy chọn học tập</h2>}
      <form className={styles.form} onSubmit={model.submit}>
        <TextField name="full_name" label="Họ và tên" defaultValue={account.full_name} maxLength={100} required />
        <Select name="current_level" label="Cấp đang học" defaultValue={account.current_level ?? ''} required={onboarding}>
          <option value="">Chọn cấp độ</option><option value="INTRO">Nhập môn</option><option value="N5">N5</option><option value="N4">N4</option>
        </Select>
        <TextField name="daily_goal" label="Mục tiêu mỗi ngày" type="number" min={1} max={20}
          defaultValue={account.daily_goal} hint="Số mục có lượt đạt." required />
        <Select name="writing_grid" label="Kiểu lưới viết" defaultValue={account.writing_grid}>
          <option value="CROSS">Có đường chữ thập</option><option value="PLAIN">Lưới trống</option>
        </Select>
        <div>
          {toggleSettings.map(([key, label]) => (
            <label key={key} className={styles.option}><input type="checkbox" name={key} defaultChecked={account[key]} />{label}</label>
          ))}
        </div>
        <div className={styles.controls}>
          <Button type="submit" disabled={model.pending}>{onboarding ? 'Bắt đầu hành trình' : 'Lưu cài đặt'}</Button>
          <Button type="button" variant="secondary" onClick={model.closeSession} disabled={model.pending}>Đăng xuất</Button>
        </div>
      </form>
    </section>
  </>
}

function Notices({ model }) {
  return <section className={styles.panel} aria-label="Thông báo cá nhân">
    {!model.result.length ? <AsyncState state="empty" title="Bạn chưa có thông báo" /> : (
      <ul className={styles.list}>
        {model.result.map((note) => {
          const link = notificationPath(note.link_path)
          return <li key={note.notification_id} className={styles.noticeRow}>
            <div>
              <Badge>{note.read_at ? 'Đã đọc' : 'Chưa đọc'}</Badge>
              <h2>{note.message}</h2>
              <p className={styles.meta}>{vietnamDate.format(new Date(note.created_at))}</p>
            </div>
            <div className={styles.controls}>
              {link && <a className={styles.noticeLink} href={link}>Mở nội dung</a>}
              {!note.read_at && <Button variant="text" disabled={model.pending}
                onClick={() => model.markRead(note.notification_id)}>Đánh dấu đã đọc</Button>}
            </div>
          </li>
        })}
      </ul>
    )}
  </section>
}

export function LiveAccountPage({ screen, href }) {
  const model = useLiveAccount(screen, href)
  const loginLink = <a href={href('account', 'login', 'guest')}>Đăng nhập</a>
  if (screen !== 'login' && model.failure?.status === 401) {
    return <AsyncState state="forbidden" title="Vui lòng đăng nhập" action={loginLink} />
  }
  if (screen === 'login' || screen === 'register') return <AccessPage screen={screen} model={model} href={href} />

  if (screen !== 'change-password' && !model.result) {
    return model.failure ? <AsyncState state="error" description={model.failure.message}
      action={<Button variant="secondary" onClick={model.refresh}>Thử lại</Button>} /> : <AsyncState state="loading" />
  }
  return <>
    {screen === 'change-password' ? <ChangePassword model={model} />
      : screen === 'notifications' ? <Notices model={model} />
      : <Settings account={model.result} model={model} screen={screen} href={href} />}
    {model.success && <p role="status" className={styles.success}>{model.success}</p>}
    {model.failure && <p role="alert" className={styles.error}>{model.failure.message}</p>}
  </>
}
