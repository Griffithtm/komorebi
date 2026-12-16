import { AsyncState, Button } from '../../../shared/ui/index.js'
import { useAssignmentList } from '../model/useLiveAssignments.js'
import { useLiveClassrooms } from '../model/useLiveClassrooms.js'
import { ToggleReport } from '../components/ClassReport.jsx'
import styles from './ClassesFlowPage.module.css'

export function TeacherDashboardPage({ href }) {
  const { items, state, reload } = useLiveClassrooms('teacher')
  const assignments = useAssignmentList('teacher')
  if (state.loading) return <AsyncState state="loading" title="Đang tải tổng quan lớp…" />
  if (state.error?.status === 401) return <AsyncState state="forbidden" title="Vui lòng đăng nhập"
    action={<a className={styles.link} href={href('account', 'login', 'guest')}>Đăng nhập</a>} />
  if (state.error?.status === 403) return <AsyncState state="forbidden" title="Cần quyền giáo viên để xem tổng quan lớp" />
  if (state.error) return <AsyncState state="error" title="Không tải được tổng quan lớp" description={state.error.message}
    action={<Button onClick={reload}>Thử lại</Button>} />

  const roster = href('classes', 'roster')
  const profile = <a className={styles.link} href={href('classes', 'application', 'learner')}>Hồ sơ và quyền hiển thị</a>
  if (!items.length) return <AsyncState state="empty" title="Bạn chưa tạo lớp nào"
    action={<div className={styles.actions}><a className={styles.link} href={roster}>Tạo lớp</a>{profile}</div>} />

  const openClasses = items.filter(({ status }) => status === 'ACTIVE')
  const openAssignments = assignments.items.filter(({ status }) => status === 'OPEN')
  return <section className={styles.panel}>
    <h2>Lớp đang quản lý</h2>
    <dl className={styles.stats}>
      <div><dt>Lớp đang mở</dt><dd>{openClasses.length}</dd></div>
      <div><dt>Lớp đã lưu trữ</dt><dd>{items.length - openClasses.length}</dd></div>
      <div><dt>Thành viên các lớp đang mở</dt><dd>{openClasses.reduce((count, classroom) => count + classroom.member_count, 0)}</dd></div>
      {!assignments.loading && !assignments.error && <>
        <div><dt>Bài giao đang mở</dt><dd>{openAssignments.length}</dd></div>
        <div><dt>Lượt chưa nộp</dt><dd>{openAssignments.reduce((count, assignment) => count + assignment.pending_count, 0)}</dd></div>
      </>}
    </dl>
    {assignments.loading && <p role="status">Đang tải tổng quan bài giao…</p>}
    {assignments.error && <AsyncState state="error" title="Không tải được tổng quan bài giao"
      action={<Button variant="secondary" onClick={assignments.retry}>Thử lại</Button>} />}
    <div className={styles.actions}>
      {profile}
      <a className={styles.link} href={roster}>Lớp và thành viên</a>
      <a className={styles.link} href={href('classes', 'assignments')}>Bài giao</a>
    </div>
    <ToggleReport report="compareClasses" />
  </section>
}
