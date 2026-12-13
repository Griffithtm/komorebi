import { Badge, Button, Dialog, Select, TextField } from '../../../shared/ui/index.js'
import { roleLabels } from '../model/accountDemo.js'
import { useProfilePreview } from '../model/useMemberPreview.js'
import styles from './AccountFlow.module.css'

const preferences = [
  ['furigana', 'Hiện furigana'],
  ['hanViet', 'Hiện âm Hán-Việt'],
  ['crossedGrid', 'Hiện đường chữ thập trên lưới viết'],
  ['strokeHints', 'Bật gợi ý nét'],
  ['audio', 'Bật âm thanh'],
]

export function ProfilePage({ role, screen, href, hasActiveTeacherClasses }) {
  const profile = useProfilePreview(role, screen, href, hasActiveTeacherClasses)
  const settings = profile.profile

  return (
    <>
      <section className={styles.panel} aria-label="Cài đặt học">
        <div className={styles.controls}>
          <Badge>{roleLabels[role]}</Badge>
          {profile.user && <span className={styles.meta}>{profile.user.email}</span>}
          {profile.user?.verified && <Badge tone="success">Email mẫu đã xác minh</Badge>}
        </div>
        {profile.avatar && <img className={styles.avatar} src={profile.avatar} alt="Ảnh đại diện xem trước" />}
        {screen !== 'onboarding' && (
          <TextField type="file" label="Xem trước ảnh đại diện" accept=".png,.jpg,.jpeg" onChange={profile.showAvatar}
            hint="JPG/PNG tối đa 2 MB. Ảnh chỉ hiển thị trong tab này." />
        )}
        <form className={styles.form} onSubmit={profile.submit}>
          <TextField name="name" label="Họ tên mẫu" defaultValue={profile.user?.name ?? ''} maxLength={80} required />
          <div className={styles.fields}>
            <Select name="level" label="Cấp đang học" defaultValue={settings.level}>
              <option>Nhập môn</option><option>N5</option><option>N4</option>
            </Select>
            <TextField name="goal" label="Mục tiêu số mục mỗi ngày" type="number" min={1} max={20} defaultValue={settings.goal} required />
          </div>
          <div className={styles.list}>
            {preferences.map(([key, label]) => (
              <label className={styles.option} key={key}><input type="checkbox" name={key} defaultChecked={settings[key]} />{label}</label>
            ))}
          </div>
          {profile.error && <p role="alert" className={styles.error}>{profile.error}</p>}
          {profile.message && <p role="status" className={styles.success}>{profile.message}</p>}
          <div className={styles.controls}><Button type="submit">{screen === 'onboarding' ? 'Lưu và bắt đầu học' : 'Lưu cài đặt'}</Button></div>
        </form>
      </section>
      {screen !== 'onboarding' && (
        <section className={styles.panel} aria-label="Quản lý dữ liệu">
          <h2>Dữ liệu và phiên dùng thử</h2>
          <div className={styles.controls}>
            <Button variant="secondary" onClick={profile.exportSettings}>Xuất cài đặt JSON</Button>
            <Button variant="secondary" onClick={profile.logout}>Đăng xuất dùng thử</Button>
            <Button variant="danger" onClick={() => profile.setDeleting(true)}>Yêu cầu xóa tài khoản mẫu</Button>
          </div>
          <Dialog open={profile.deleting} onClose={() => profile.setDeleting(false)} title="Yêu cầu xóa tài khoản mẫu"
            description="Bản mẫu chuyển tài khoản sang chờ xóa. Bạn có 30 ngày để đăng nhập và hủy yêu cầu.">
            <div className={styles.controls}>
              <Button variant="secondary" onClick={() => profile.setDeleting(false)}>Giữ tài khoản</Button>
              <Button variant="danger" onClick={profile.deleteAccount}>Gửi yêu cầu xóa</Button>
            </div>
          </Dialog>
        </section>
      )}
    </>
  )
}
