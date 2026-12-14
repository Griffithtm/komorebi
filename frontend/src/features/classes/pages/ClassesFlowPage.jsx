import { AsyncState, Badge, Button, TextField } from '../../../shared/ui/index.js'
import { ClassGame } from '../components/ClassGame.jsx'
import { LiveClassroomsPage } from './LiveClassroomsPage.jsx'
import { TeacherDirectoryPage } from './TeacherDirectoryPage.jsx'
import { TeacherDashboardPage } from './TeacherDashboardPage.jsx'
import { OwnTeacherApplicationPage } from './TeacherApplicationsPage.jsx'
import { LiveAssignmentsPage } from './LiveAssignmentsPage.jsx'
import { LiveGradebookPage } from './LiveGradebookPage.jsx'
import { applicationStatus } from '../model/classView.js'
import { useClassesPage } from '../model/useClassesPage.js'
import styles from './ClassesFlowPage.module.css'

const titles = {
  application: 'Đơn giáo viên', teachers: 'Danh bạ giáo viên', 'manage-teachers': 'Quản lý giáo viên',
  dashboard: 'Tổng quan lớp', gradebook: 'Những bước tiến trong lớp', game: 'Đấu nhóm',
}
function ManageTeacher({ model }) {
  return <section className={styles.panel}>
    <h2>Giáo viên mẫu</h2><Badge>{applicationStatus[model.data.teacherStatus]}</Badge>
    {model.data.teacherStatus === 'APPROVED' ? <form className={styles.form} onSubmit={model.suspend}>
      <p>Khi tạm ngưng, hồ sơ công khai bị ẩn và các lớp được lưu trữ.</p>
      <TextField name="reason" label="Lý do tạm ngưng" required maxLength={200} />
      <Button type="submit" variant="danger">Tạm ngưng giáo viên</Button>
    </form> : <>
      <p>Lý do: {model.data.suspensionReason}</p>
      <p>Khôi phục giáo viên giữ các lớp ở trạng thái lưu trữ.</p>
      <Button variant="secondary" onClick={model.restore}>Khôi phục giáo viên</Button>
    </>}
  </section>
}

const pages = { 'manage-teachers': ManageTeacher, game: ClassGame }

export function ClassesFlowPage({ role, screen, href, onNotice }) {
  const livePages = {
    roster: <LiveClassroomsPage role={role} href={href} />,
    teachers: <TeacherDirectoryPage />,
    dashboard: <TeacherDashboardPage href={href} />,
    application: <OwnTeacherApplicationPage href={href} />,
    assignments: <LiveAssignmentsPage role={role} href={href} />,
    gradebook: <LiveGradebookPage href={href} />,
  }
  return <div className={styles.stack}>
    {!['roster', 'assignments'].includes(screen) && <header className={styles.header}>
      <h1>{titles[screen] ?? 'Lớp học'}</h1>
      {screen === 'gradebook' && <p>Bài làm, chuỗi ngày học và tỷ lệ thuộc cấp của học viên trong lớp bạn sở hữu.</p>}
    </header>}
    {livePages[screen] ?? <ClassesPreviewPage role={role} screen={screen} href={href} onNotice={onNotice} />}
  </div>
}

function ClassesPreviewPage({ role, screen, href, onNotice }) {
  const model = useClassesPage(onNotice)
  const Page = pages[screen]
  return <>
    <p className={styles.muted}>Bản xem trước · Dữ liệu mẫu</p>
    {model.error && <p role="alert" className={styles.error}>{model.error}</p>}
    {model.notice && <p role="status" className={styles.status}>{model.notice}</p>}
    {Page ? <Page role={role} href={href} model={model} /> : <AsyncState state="empty" title="Không tìm thấy trang lớp học" />}
  </>
}
