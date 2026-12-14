import { PreviewPage } from '../features/ui-preview/index.js'
import { AccountFlowPage, AdminDashboardPage, publishDemoNotice } from '../features/account/index.js'
import { ClassesFlowPage, findPreviewAssignment, recordAssignmentCompletion, recordAssignmentStart, TeacherApplicationReviewPage } from '../features/classes/index.js'
import { DictionaryFlowPage } from '../features/dictionary/index.js'
import { ExamsFlowPage } from '../features/exams/index.js'
import { PracticeFlowPage } from '../features/practice/index.js'
import { AsyncState } from '../shared/ui/index.js'
import { RoleLayout } from './layouts/RoleLayout.jsx'
import { PortalLayout } from './layouts/PortalLayout.jsx'
import { PortalHome } from './PortalHome.jsx'
import { parsePortalRoute, portalHref } from './portalRoutes.js'
import { findRole, roles } from './roles.js'

const screens = { account: AccountFlowPage, classes: ClassesFlowPage, dictionary: DictionaryFlowPage, exams: ExamsFlowPage, practice: PracticeFlowPage }

export function AppRouter() {
  const pathname = window.location.pathname
  if (pathname.startsWith('/preview/')) {
    const previewRole = pathname.replace(/\/+$/, '') === '/preview/guest' ? roles[0] : findRole(pathname)
    return <RoleLayout roles={roles} selected={previewRole}>{previewRole
      ? <PreviewPage role={previewRole} />
      : <h1>Không tìm thấy trang xem trước</h1>}</RoleLayout>
  }

  const route = parsePortalRoute(pathname)
  const role = route?.role ?? roles[0]
  const roleId = role.theme
  const flow = route?.flow
  const screen = route?.screen
  const href = (target, action, forRole = roleId) => portalHref(forRole, target, action)
  const Page = flow === 'account' && screen === 'teacher-requests' ? TeacherApplicationReviewPage : screens[flow]
  const request = new URLSearchParams(window.location.search)
  const hasAssignment = roleId === 'learner' && ['practice','exams'].includes(flow) && request.has('assignment')
  const assignment = hasAssignment ? findPreviewAssignment(request.get('class'),request.get('assignment')) : undefined
  const returnHref = hasAssignment ? href('classes','assignments','learner') : undefined
  function completeAssignment(result) {
    if (assignment && recordAssignmentCompletion(assignment, result)) {
      publishDemoNotice({ audience:'teacher', message:'Học viên đã nộp bài mẫu: ' + assignment.title })
    }
  }

  return (
    <PortalLayout role={role} flow={flow} screen={screen}>
      {!route || flow && !Page ? (
        <AsyncState state="empty" title="Không tìm thấy trang" action={<a href={href()}>Về trang chủ</a>} />
      ) : !flow ? (
        roleId === 'admin' ? <AdminDashboardPage href={href} /> : <PortalHome role={role} href={href} />
      ) : !route.permitted ? (
        <AsyncState state="forbidden" description="Chọn vai trò phù hợp để xem phần này trong bản mẫu." action={<a href={href()}>Về trang vai trò</a>} />
      ) : hasAssignment && !assignment ? (
        <AsyncState state="error" title="Bài giao mẫu không còn mở" action={<a href={returnHref}>Về bài được giao</a>} />
      ) : (
        <Page role={roleId} screen={screen} href={href} onNotice={publishDemoNotice} assignment={assignment}
          onStart={assignment ? () => recordAssignmentStart(assignment) : undefined}
          onComplete={completeAssignment} assignmentReturnHref={returnHref} />
      )}
    </PortalLayout>
  )
}
