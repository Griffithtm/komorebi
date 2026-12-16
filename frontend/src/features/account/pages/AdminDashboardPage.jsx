import { AsyncState, Badge, Button, ButtonLink, Select, Table } from '../../../shared/ui/index.js'
import { formatVietnamDate } from '../../../shared/lib/formatDate.js'
import { useAdminDashboard } from '../model/useAdminDashboard.js'
import styles from './AccountFlow.module.css'

const dauColumns = [
  { key: 'date', label: 'Ngày (giờ Việt Nam)' },
  { key: 'active_learners', label: 'Người học hoạt động', align: 'right' },
]

export function AdminDashboardPage({ href }) {
  const model = useAdminDashboard()

  if (model.failure?.status === 401 || model.failure?.status === 403) {
    return (
      <section className={styles.panel}>
        <AsyncState state="forbidden" description={model.failure.message}
          action={<ButtonLink href={href('account', 'login', 'guest')}>Đăng nhập quản trị</ButtonLink>} />
      </section>
    )
  }
  if (model.failure) {
    return (
      <section className={styles.panel}>
        <AsyncState state="error" title="Không tải được Dashboard Admin" description={model.failure.message}
          action={<Button variant="secondary" onClick={model.refresh}>Thử lại</Button>} />
      </section>
    )
  }
  if (!model.data) {
    return (
      <section className={styles.panel}>
        <AsyncState state="loading" title="Đang tải số liệu tổng quan…" />
      </section>
    )
  }

  const { accounts, pending_teacher_applications: pendingApps, unreviewed_content: unreviewed,
    open_content_reports: openReports, daily_active_learners: dau } = model.data
  const unreviewedTotal = (unreviewed?.exams ?? 0) + (unreviewed?.grammar_versions ?? 0)

  return (
    <div className={styles.flow}>
      <header className={styles.headingRow}>
        <div>
          <h1>Dashboard Quản trị</h1>
          <p className={styles.meta}>Theo dõi tài khoản, đơn giáo viên, nội dung chưa hậu kiểm, báo lỗi và người học hoạt động.</p>
        </div>
        <Button type="button" variant="secondary" onClick={model.refresh}>Làm mới</Button>
      </header>

      <section className={styles.metricsGrid} aria-label="Chỉ số tổng quan">
        <article className={styles.metricCard}>
          <p className={styles.meta}>Tài khoản hệ thống</p>
          <p className={styles.metricValue}>{accounts.total}</p>
          <div className={styles.metricMetaList}>
            <span>Học viên: <strong>{accounts.by_role.LEARNER}</strong></span>
            <span>Giáo viên: <strong>{accounts.by_role.TEACHER}</strong></span>
            <span>Biên tập: <strong>{accounts.by_role.CONTENT_MANAGER}</strong></span>
            <span>Admin: <strong>{accounts.by_role.ADMIN}</strong></span>
          </div>
          <div className={styles.controls}>
            <Badge tone="success">Hoạt động: {accounts.by_status.ACTIVE}</Badge>
            <Badge tone="warning">Khóa tạm: {accounts.by_status.LOCKED}</Badge>
          </div>
          <ButtonLink variant="secondary" className={styles.metricAction} href={href('account', 'admin', 'admin')}>Quản lý tài khoản</ButtonLink>
        </article>

        <article className={styles.metricCard}>
          <p className={styles.meta}>Đơn giáo viên chờ duyệt</p>
          <p className={styles.metricValue}>{pendingApps}</p>
          <p className={styles.meta}>Đơn ở trạng thái PENDING cần xem xét và ghi nhận kết quả.</p>
          <ButtonLink variant="secondary" className={styles.metricAction} href={href('account', 'teacher-requests', 'admin')}>Xét đơn giáo viên</ButtonLink>
        </article>

        <article className={styles.metricCard}>
          <p className={styles.meta}>Nội dung chưa hậu kiểm</p>
          <p className={styles.metricValue}>{unreviewedTotal}</p>
          <p className={styles.meta}>Đề thi: {unreviewed?.exams ?? 0} · Ngữ pháp: {unreviewed?.grammar_versions ?? 0}</p>
          <ButtonLink variant="secondary" className={styles.metricAction} href={href('exams', 'moderation', 'admin')}>Mở hàng hậu kiểm</ButtonLink>
        </article>

        <article className={styles.metricCard}>
          <p className={styles.meta}>Báo lỗi nội dung đang mở</p>
          <p className={styles.metricValue}>{openReports}</p>
          <p className={styles.meta}>Báo cáo trạng thái OPEN chờ xử lý theo BR-21.</p>
          <ButtonLink variant="secondary" className={styles.metricAction} href={href('dictionary', 'reports', 'admin')}>Xem báo lỗi</ButtonLink>
        </article>
      </section>

      <section className={styles.panel} aria-label="Người học hoạt động mỗi ngày">
        <div className={styles.toolbar}>
          <div>
            <h2>Người học hoạt động mỗi ngày (DAU)</h2>
            <p className={styles.meta}>Tính theo ngày giờ Việt Nam (UTC+7) từ lượt luyện tập và lượt thi.</p>
          </div>
          <Select label="Khoảng thời gian" value={String(model.days)}
            onChange={(event) => model.setDays(Number(event.currentTarget.value))}>
            <option value="7">7 ngày gần nhất</option>
            <option value="30">30 ngày gần nhất</option>
          </Select>
        </div>
        {!dau?.length ? (
          <AsyncState state="empty" title="Chưa có hoạt động trong khoảng thời gian này." />
        ) : (
          <Table caption="Số người học hoạt động theo ngày" columns={dauColumns}
            rows={dau.map((entry) => ({
              id: entry.date,
              date: formatVietnamDate(entry.date + 'T00:00:00+07:00'),
              active_learners: entry.active_learners,
            }))} />
        )}
      </section>
    </div>
  )
}
