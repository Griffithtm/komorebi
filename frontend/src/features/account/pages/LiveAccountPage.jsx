import { useEffect, useRef, useState } from 'react'
import { AsyncState, Badge, Button, Dialog, Select, TextField } from '../../../shared/ui/index.js'
import { formatVietnamDateTime } from '../../../shared/lib/formatDate.js'
import { toggleSettings, useLiveAccount } from '../model/useLiveAccount.js'
import { OtpCountdown, PasswordChecklist } from './AccountHelpers.jsx'
import styles from './AccountFlow.module.css'

function AccessPage({ screen, model, href }) {
  const creating = screen === 'register'
  const query = new URLSearchParams(globalThis.location.search)
  const registered = !creating && query.has('registered')
  const verified = !creating && query.has('verified')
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
  return <div className={styles.accessLayout}>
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
              <Button type="button" variant="secondary" disabled={model.pending}
                onClick={() => { setOtpResendTick((n) => n + 1); model.resendEmailOtp() }}>Gửi lại mã OTP</Button>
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
}

function ChangePassword({ account, model }) {
  const settingInitial = account?.has_password === false
  const [newPassword, setNewPassword] = useState('')
  return <section className={styles.panel}>
    {account?.must_change_password && (
      <p role="status" className={styles.meta}>Tài khoản nhân sự cần đổi mật khẩu ở lần đăng nhập đầu tiên trước khi sử dụng hệ thống.</p>
    )}
    <form className={styles.form} onSubmit={model.submit}>
      {!settingInitial && (
        <TextField name="current_password" label="Mật khẩu hiện tại" type="password" autoComplete="current-password"
          maxLength={72} required />
      )}
      <TextField name="new_password" label={settingInitial ? 'Mật khẩu mới cho tài khoản Google' : 'Mật khẩu mới'}
        type="password" autoComplete="new-password" minLength={8} maxLength={72}
        value={newPassword} onChange={(event) => setNewPassword(event.currentTarget.value)} required />
      <PasswordChecklist value={newPassword} />
      <div className={styles.controls}>
        <Button type="submit" disabled={model.pending}>{settingInitial ? 'Tạo mật khẩu' : 'Đổi mật khẩu'}</Button>
        {model.result && !model.result.must_change_password && (
          <Button type="button" variant="secondary" onClick={() => model.navigate(model.result)}>Tiếp tục</Button>
        )}
        <Button type="button" variant="text" onClick={model.closeSession} disabled={model.pending}>Đăng xuất</Button>
      </div>
    </form>
  </section>
}

function Settings({ account, model, href, screen, role }) {
  if (account.must_change_password) return <AsyncState state="forbidden" title="Bạn cần đổi mật khẩu"
    action={<a href={href('account', 'change-password')}>Đổi mật khẩu</a>} />
  const onboarding = screen === 'onboarding'
  const canStudy = role === 'learner' || role === 'teacher'
  const initials = (account.full_name ?? 'K').trim().slice(0, 1).toUpperCase()
  const [dailyGoal, setDailyGoal] = useState(account.daily_goal ?? 5)
  const [writingGrid, setWritingGrid] = useState(account.writing_grid ?? 'CROSS')

  useEffect(() => {
    setDailyGoal(account.daily_goal ?? 5)
    setWritingGrid(account.writing_grid ?? 'CROSS')
  }, [account.daily_goal, account.writing_grid])

  const authMethod = account.has_password && account.has_google ? 'Mật khẩu & Google'
    : account.has_google ? 'Google OAuth'
      : 'Mật khẩu'

  return <>
    {!onboarding && <section className={styles.panel}>
      <h2>Thông tin tài khoản &amp; Bảo mật</h2>
      <div className={styles.profileHeader}>
        {account.avatar_url
          ? <img className={styles.avatar} src={account.avatar_url} alt="Ảnh đại diện" />
          : <div className={styles.avatarFallback} aria-hidden="true">{initials}</div>}
        <div className={styles.profileMeta}>
          <p><strong>{account.full_name}</strong> · {account.email}</p>
          <div className={styles.controls}>
            <Badge tone={account.email_verified ? 'success' : 'neutral'}>
              {account.email_verified ? 'Email đã xác minh' : 'Email chưa xác minh'}
            </Badge>
            <Badge tone="neutral">{authMethod}</Badge>
            {account.is_teacher && (
              <a className={styles.noticeLink} href={role === 'teacher' ? href('practice', 'progress', 'learner') : href('classes', 'dashboard', 'teacher')}>
                {role === 'teacher' ? 'Chuyển sang phần học' : 'Chuyển sang giảng dạy'}
              </a>
            )}
          </div>
        </div>
      </div>
      <dl className={styles.detailGrid}>
        <div><dt>Phương thức đăng nhập</dt><dd>{authMethod}</dd></div>
        <div><dt>Đăng nhập gần nhất</dt><dd>{account.last_login_at ? formatVietnamDateTime(account.last_login_at) : '—'}</dd></div>
        <div><dt>Ngày tham gia</dt><dd>{account.created_at ? formatVietnamDateTime(account.created_at) : '—'}</dd></div>
      </dl>
      <div className={styles.controls}>
        <TextField type="file" label="Ảnh đại diện" accept=".png,.jpg,.jpeg" onChange={model.selectAvatar}
          hint="Định dạng JPG hoặc PNG, tối đa 2 MB." disabled={model.pending} />
        {account.avatar_url && (
          <Button type="button" variant="secondary" onClick={model.removeAvatar} disabled={model.pending}>Xóa ảnh</Button>
        )}
      </div>
      {model.avatarError && <p role="alert" className={styles.error}>{model.avatarError}</p>}
    </section>}

    <section className={styles.panel}>
      {!onboarding && <h2>{canStudy ? 'Tùy chọn học tập' : 'Cập nhật hồ sơ'}</h2>}
      <form className={styles.form} onSubmit={model.submit}
        key={`${account.full_name}-${account.daily_goal}-${account.writing_grid}-${account.show_furigana}-${account.show_han_viet}-${account.show_stroke_hint}`}>
        <TextField name="full_name" label="Họ và tên" defaultValue={account.full_name} maxLength={100} required />
        {canStudy && <>
          <Select name="current_level" label="Cấp đang học" defaultValue={account.current_level ?? ''} required={onboarding}>
            <option value="">Chọn cấp độ</option><option value="INTRO">Nhập môn</option><option value="N5">N5</option><option value="N4">N4</option>
          </Select>
          <div className={styles.rangeField}>
            <label htmlFor="profile-daily-goal">Mục tiêu mỗi ngày <strong>{dailyGoal} mục / ngày</strong></label>
            <input id="profile-daily-goal" name="daily_goal" type="range" min={1} max={20}
              value={dailyGoal} onChange={(event) => setDailyGoal(Number(event.currentTarget.value))} />
            <span className={styles.meta}>Số mục có lượt đạt mỗi ngày (từ 1 đến 20).</span>
          </div>
          <div className={styles.field}>
            <span>Kiểu lưới viết</span>
            <input type="hidden" name="writing_grid" value={writingGrid} />
            <div className={styles.segmented} role="group" aria-label="Kiểu lưới viết">
              <button type="button" className={styles.segBtn} aria-pressed={writingGrid === 'CROSS'}
                onClick={() => setWritingGrid('CROSS')}>田 Đường chữ thập</button>
              <button type="button" className={styles.segBtn} aria-pressed={writingGrid === 'PLAIN'}
                onClick={() => setWritingGrid('PLAIN')}>□ Lưới trống</button>
            </div>
          </div>
          <div>
            {toggleSettings.map(([key, label]) => (
              <label key={key} className={styles.option}><input type="checkbox" name={key} defaultChecked={account[key]} />{label}</label>
            ))}
          </div>
        </>}
        <div className={styles.controls}>
          <Button type="submit" disabled={model.pending}>{onboarding ? 'Bắt đầu hành trình' : canStudy ? 'Lưu cài đặt' : 'Lưu hồ sơ'}</Button>
          {!onboarding && canStudy && (
            <Button type="button" variant="secondary" onClick={model.resetStudyDefaults} disabled={model.pending}>Đặt lại mặc định</Button>
          )}
          <Button type="button" variant="secondary" onClick={model.closeSession} disabled={model.pending}>Đăng xuất</Button>
        </div>
      </form>
    </section>

    {!onboarding && canStudy && <section className={styles.panel} aria-label="Dữ liệu cá nhân">
      <h2>Dữ liệu cá nhân</h2>
      <p className={styles.meta}>Xem trước hoặc tải tiến độ học dưới dạng JSON (5 bảng), hoặc gửi yêu cầu xóa tài khoản (có 30 ngày để hủy).</p>
      <div className={styles.controls}>
        <Button type="button" variant="secondary" onClick={model.openJsonPreview} disabled={model.pending}>Xem trước JSON</Button>
        <Button type="button" variant="secondary" onClick={model.exportJson} disabled={model.pending}>Tải dữ liệu học (JSON)</Button>
        <Button type="button" variant="danger" onClick={model.openDeleteDialog} disabled={model.pending}>Yêu cầu xóa tài khoản</Button>
      </div>
      <Dialog open={Boolean(model.jsonPreview)} onClose={model.closeJsonPreview}
        title="Xem trước dữ liệu cá nhân (JSON)"
        description="Bản chụp nhất quán 5 bảng (user_account, mastery, practice_attempt, exam_attempt, submission) trong transaction RepeatableRead.">
        {model.jsonPreview && (
          <pre className={styles.jsonPreview}>{JSON.stringify(model.jsonPreview, null, 2)}</pre>
        )}
        <div className={styles.controls}>
          <Button type="button" variant="secondary" onClick={model.closeJsonPreview}>Đóng</Button>
          <Button type="button" onClick={model.exportJson} disabled={model.pending}>Tải tệp JSON</Button>
        </div>
      </Dialog>
      <Dialog open={model.confirmDeleteOpen} onClose={model.closeDeleteDialog}
        title="Yêu cầu xóa tài khoản"
        description="Tài khoản sẽ chuyển sang chờ xóa và tự động xóa hẳn sau 30 ngày. Bạn có thể đăng nhập lại trong 30 ngày để hủy.">
        <div className={styles.controls}>
          <Button type="button" variant="secondary" onClick={model.closeDeleteDialog} disabled={model.pending}>Giữ tài khoản</Button>
          <Button type="button" variant="danger" onClick={model.confirmDeletion} disabled={model.pending}>Gửi yêu cầu xóa</Button>
        </div>
      </Dialog>
    </section>}
  </>
}

export function LiveAccountPage({ role, screen, href }) {
  const model = useLiveAccount(screen, href)
  const loginLink = <a href={href('account', 'login', 'guest')}>Đăng nhập</a>
  if (screen !== 'login' && model.failure?.status === 401) {
    return <AsyncState state="forbidden" title="Vui lòng đăng nhập" action={loginLink} />
  }
  if (screen === 'login' || screen === 'register') return <AccessPage screen={screen} model={model} href={href} />

  if (!model.result) {
    return model.failure ? <AsyncState state="error" description={model.failure.message}
      action={<Button variant="secondary" onClick={model.refresh}>Thử lại</Button>} /> : <AsyncState state="loading" />
  }
  return <>
    {screen === 'change-password'
      ? <ChangePassword account={model.result} model={model} />
      : <Settings account={model.result} model={model} screen={screen} href={href} role={role} />}
    {model.success && <p role="status" className={styles.success}>{model.success}</p>}
    {model.failure && <p role="alert" className={styles.error}>{model.failure.message}</p>}
  </>
}
