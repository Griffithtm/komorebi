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
  gradebook: 'Bảng điểm', game: 'Đấu nhóm',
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
    {!['roster', 'assignments', 'dashboard'].includes(screen) && <header className={styles.header}>
      <h1>{titles[screen] ?? 'Lớp học'}</h1>
      {screen === 'gradebook' && <p>Theo dõi bài nộp và gửi nhận xét cho từng học viên.</p>}
    </header>}
    {livePages[screen] ?? <AsyncState state="empty" title="Không tìm thấy trang lớp học" />}
  </div>
}
