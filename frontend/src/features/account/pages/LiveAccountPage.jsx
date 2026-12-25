import { useEffect, useState } from 'react'
import { AsyncState, Badge, Button, ButtonLink, Select, TextField } from '../../../shared/ui/index.js'
import { formatVietnamDateTime } from '../../../shared/lib/formatDate.js'
import { toggleSettings, useLiveAccount } from '../model/useLiveAccount.js'
import { AccessPage } from './AccessPage.jsx'
import { PasswordChecklist } from './AccountHelpers.jsx'
import { AvatarPicker } from './AvatarPicker.jsx'
import styles from './AccountFlow.module.css'

function ChangePassword({ account, model }) {
  const settingInitial = account?.has_password === false
  const [newPassword, setNewPassword] = useState('')
  return (
    <section className={styles.panel}>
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
  )
}

function Settings({ account, model, href, screen, role }) {
  const onboarding = screen === 'onboarding'
  const canStudy = role === 'learner' || role === 'teacher'
  const initials = (account.full_name ?? 'K').trim().slice(0, 1).toUpperCase()
  const [dailyGoal, setDailyGoal] = useState(account.daily_goal ?? 5)
  const [writingGrid, setWritingGrid] = useState(account.writing_grid ?? 'CROSS')

  useEffect(() => {
    setDailyGoal(account.daily_goal ?? 5)
    setWritingGrid(account.writing_grid ?? 'CROSS')
  }, [account.daily_goal, account.writing_grid])

  if (account.must_change_password) {
    return <AsyncState state="forbidden" title="Bạn cần đổi mật khẩu" action={<a href={href('account', 'change-password')}>Đổi mật khẩu</a>} />
  }

  const authMethod = account.has_password && account.has_google ? 'Mật khẩu & Google'
    : account.has_google ? 'Google OAuth'
      : 'Mật khẩu'

  return (
    <>
      {!onboarding && (
        <section className={styles.panel}>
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
          <AvatarPicker fullName={account.full_name} avatarUrl={account.avatar_url}
            pending={model.pending} error={model.avatarError}
            onSelect={model.selectAvatar} onRemove={model.removeAvatar} />
          <div className={styles.controls}>
            <ButtonLink variant="secondary" href={href('account', 'change-password', role)}>Đổi mật khẩu</ButtonLink>
          </div>
        </section>
      )}

      <section className={styles.panel}>
        {!onboarding && <h2>{canStudy ? 'Tùy chọn học tập' : 'Cập nhật hồ sơ'}</h2>}
        {onboarding && (
          <AvatarPicker fullName={account.full_name} avatarUrl={account.avatar_url}
            pending={model.pending} error={model.avatarError} optional
            onSelect={model.selectAvatar} onRemove={model.removeAvatar} />
        )}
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
            <Button type="button" variant={onboarding ? 'text' : 'secondary'} onClick={model.closeSession} disabled={model.pending}>Đăng xuất</Button>
          </div>
        </form>
      </section>

      {!onboarding && canStudy && (
        <section className={styles.panel} aria-label="Dữ liệu và quyền riêng tư">
          <h2>Dữ liệu &amp; Quyền riêng tư</h2>
          <p className={styles.meta}>Xem thống kê dữ liệu học (5 bảng), xuất bản sao lưu JSON/CSV hoặc gửi yêu cầu xóa tài khoản 30 ngày.</p>
          <div className={styles.controls}>
            <ButtonLink variant="secondary" href={href('account', 'privacy', role)}>Mở Dữ liệu &amp; Quyền riêng tư</ButtonLink>
          </div>
        </section>
      )}
    </>
  )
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
  return (
    <>
      {screen === 'change-password'
        ? <ChangePassword account={model.result} model={model} />
        : <Settings account={model.result} model={model} screen={screen} href={href} role={role} />}
      {model.success && <p role="status" className={styles.success}>{model.success}</p>}
      {model.failure && <p role="alert" className={styles.error}>{model.failure.message}</p>}
    </>
  )
}
