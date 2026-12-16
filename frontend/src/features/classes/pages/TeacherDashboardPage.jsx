import { AsyncState, Badge, Button, ButtonLink } from '../../../shared/ui/index.js'
import { ClassIcon } from '../components/ClassIcon.jsx'
import { ClassMetrics } from '../components/ClassMetrics.jsx'
import { ReportBody } from '../components/ClassReport.jsx'
import { formatDeadline, gradebookHref } from '../model/classView.js'
import { useActivity } from '../model/useClassActivity.js'
import { liveAssignmentTypes, useAssignmentList } from '../model/useLiveAssignments.js'
import { useLiveClassrooms } from '../model/useLiveClassrooms.js'
import styles from './ClassesFlowPage.module.css'
import dash from './TeacherDashboardPage.module.css'

function ClassProgress({ href }) {
  const data = useActivity('compareClasses')
  const rows = data.items ?? []
  const total = rows.reduce((sum, row) => sum + row.total, 0)
  const submitted = rows.reduce((sum, row) => sum + row.submitted, 0)
  const rate = total ? Math.round(submitted * 100 / total) : 0

  return <div className={dash.overview}>
    <section className={styles.card}>
      <div className={styles.subhead}>
        <h2>So sánh các lớp</h2>
        <a className={styles.link} href={href('classes', 'roster')}>Lớp và thành viên <ClassIcon name="arrow" size={16} /></a>
      </div>
      <ReportBody report="compareClasses" data={data} />
    </section>
    <section className={styles.card}>
      <h2>Tỷ lệ nộp bài</h2>
      <div className={dash.completion}>
        <div className={dash.ring}>
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <circle cx="50" cy="50" r="44" />
            {rate > 0 && <circle cx="50" cy="50" r="44" pathLength="100" transform="rotate(-90 50 50)"
              strokeDasharray={rate + ' 100'} />}
          </svg>
          <strong>{total ? rate + '%' : '—'}</strong>
        </div>
        {total ? <dl>
          <div><dt>Đã nộp</dt><dd>{submitted}</dd></div>
          <div><dt>Chưa nộp hoặc bỏ lỡ</dt><dd>{total - submitted}</dd></div>
        </dl> : <p className={styles.muted}>{data.loading ? 'Đang tải…' : data.error ? 'Chưa tải được kết quả.' : 'Chưa có lượt giao bài.'}</p>}
      </div>
    </section>
  </div>
}

function AssignmentRows({ href, assignments }) {
  if (assignments.loading) return <AsyncState state="loading" title="Đang tải tổng quan bài giao…" />
  if (assignments.error) return <AsyncState state="error" title="Không tải được tổng quan bài giao"
    description={assignments.error.message} action={<Button variant="secondary" onClick={assignments.retry}>Thử lại</Button>} />
  if (!assignments.items.length) return <p className={styles.muted}>Chưa có bài giao. Vào Giao bài để chọn nội dung cho lớp.</p>
  return <ul className={dash.recent}>{assignments.items.slice(0, 5).map((item) => (
    <li key={item.id}>
      <a href={gradebookHref(href, item)}>
        <span className={styles.iconBox}><ClassIcon name={item.type.endsWith('EXAM') ? 'file' : 'book'} /></span>
        <div><strong>{item.title}</strong><small>{item.class_name} · {liveAssignmentTypes[item.type]}</small></div>
        <time dateTime={item.due_at} title="Hạn nộp"><ClassIcon name="calendar" size={16} />{formatDeadline(item.due_at)}</time>
        <Badge tone={item.status === 'OPEN' ? 'success' : 'neutral'}>{item.status === 'OPEN' ? 'Đang mở' : 'Đã đóng'}</Badge>
        <span className={styles.link}>Bảng điểm <ClassIcon name="chevron" size={16} /></span>
      </a>
    </li>
  ))}</ul>
}

function RecentAssignments({ href, assignments }) {
  return <section className={styles.card}>
    <div className={styles.subhead}>
      <h2>Bài giao gần đây</h2>
      <a className={styles.link} href={href('classes', 'assignments')}>Xem tất cả <ClassIcon name="arrow" size={16} /></a>
    </div>
    <AssignmentRows href={href} assignments={assignments} />
  </section>
}

function DashboardContent({ href, classrooms, assignments }) {
  const { items, state, reload } = classrooms
  if (state.loading) return <AsyncState state="loading" title="Đang tải tổng quan lớp…" />
  if ([401, 403].includes(state.error?.status)) return <AsyncState state="forbidden"
    title={state.error.status === 401 ? 'Vui lòng đăng nhập' : 'Cần quyền giáo viên để xem tổng quan lớp'}
    action={<a href={href('account', 'login', 'guest')}>Đăng nhập</a>} />
  if (state.error) return <AsyncState state="error" title="Không tải được tổng quan lớp" description={state.error.message}
    action={<Button onClick={reload}>Thử lại</Button>} />
  if (!items.length) return <section className={styles.card}>
    <AsyncState state="empty" title="Bạn chưa tạo lớp nào"
      description="Mở Lớp và thành viên để tạo lớp đầu tiên và lấy mã mời học viên."
      action={<a className={styles.link} href={href('classes', 'roster')}>Tạo lớp <ClassIcon name="arrow" /></a>} />
  </section>

  const active = items.filter(({ status }) => status === 'ACTIVE')
  const open = assignments.items.filter(({ status }) => status === 'OPEN')
  const ready = !assignments.loading && !assignments.error
  const archived = items.length - active.length
  const pending = open.reduce((count, item) => count + item.pending_count, 0)
  return <>
    <ClassMetrics label="Lớp đang quản lý" metrics={[
      { icon: 'school', title: 'Lớp đang mở', value: active.length, note: archived ? archived + ' đã lưu trữ' : null },
      { icon: 'users', title: 'Sĩ số các lớp mở', value: active.reduce((count, room) => count + room.member_count, 0) },
      { icon: 'file', title: 'Bài giao đang mở', value: ready ? open.length : null },
      { icon: 'clock', title: 'Lượt chưa nộp', value: ready ? pending : null, tone: pending ? 'warning' : undefined },
    ]} />
    <ClassProgress href={href} />
    <RecentAssignments href={href} assignments={assignments} />
  </>
}

export function TeacherDashboardPage({ href }) {
  const classrooms = useLiveClassrooms('teacher')
  const { items, state } = classrooms
  const assignments = useAssignmentList('teacher')
  const hasActive = items.some((c) => c.status === 'ACTIVE')
  return <>
    <header className={styles.titleRow}>
      <div className={styles.header}>
        <h1>Tổng quan lớp</h1>
        <p>Theo dõi sĩ số, bài giao và tiến độ nộp bài của các lớp.</p>
      </div>
      {!state.loading && !state.error && <div className={styles.actions}>
        <ButtonLink variant="secondary" href={href('classes', 'application', 'learner')}>
          <ClassIcon name="user" size={16} />Hồ sơ và quyền hiển thị
        </ButtonLink>
        <ButtonLink href={href('classes', hasActive ? 'assignments' : 'roster')}>
          <ClassIcon name={hasActive ? 'file' : 'school'} size={16} />{hasActive ? 'Giao bài' : 'Lớp và thành viên'}
        </ButtonLink>
      </div>}
    </header>
    <DashboardContent href={href} classrooms={classrooms} assignments={assignments} />
  </>
}
