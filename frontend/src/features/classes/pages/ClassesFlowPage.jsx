import { AsyncState } from '../../../shared/ui/index.js'
import { ClassGame } from '../components/ClassGame.jsx'
import { LiveClassroomsPage } from './LiveClassroomsPage.jsx'
import { TeacherDirectoryPage } from './TeacherDirectoryPage.jsx'
import { TeacherDashboardPage } from './TeacherDashboardPage.jsx'
import { ManageTeachersPage, OwnTeacherApplicationPage } from './TeacherApplicationsPage.jsx'
import { LiveAssignmentsPage } from './LiveAssignmentsPage.jsx'
import { LiveGradebookPage } from './LiveGradebookPage.jsx'
import styles from './ClassesFlowPage.module.css'

const titles = {
  application: 'Đơn giáo viên', teachers: 'Danh bạ giáo viên', 'manage-teachers': 'Quản lý giáo viên',
  dashboard: 'Tổng quan lớp', gradebook: 'Những bước tiến trong lớp', game: 'Đấu nhóm',
}
export function ClassesFlowPage({ role, screen, href }) {
  const livePages = {
    roster: <LiveClassroomsPage role={role} href={href} />,
    teachers: <TeacherDirectoryPage />,
    dashboard: <TeacherDashboardPage href={href} />,
    application: <OwnTeacherApplicationPage href={href} />,
    'manage-teachers': <ManageTeachersPage href={href} />,
    game: <ClassGame />,
    assignments: <LiveAssignmentsPage role={role} href={href} />,
    gradebook: <LiveGradebookPage href={href} />,
  }
  return <div className={styles.stack}>
    {!['roster', 'assignments'].includes(screen) && <header className={styles.header}>
      <h1>{titles[screen] ?? 'Lớp học'}</h1>
      {screen === 'gradebook' && <p>Bài làm, chuỗi ngày học và tỷ lệ thuộc cấp của học viên trong lớp bạn sở hữu.</p>}
    </header>}
    {livePages[screen] ?? <AsyncState state="empty" title="Không tìm thấy trang lớp học" />}
  </div>
}
