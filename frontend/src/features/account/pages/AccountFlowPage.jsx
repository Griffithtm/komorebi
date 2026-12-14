import { AsyncState } from '../../../shared/ui/index.js'
import { findAccountRoute, listAccountRoutes } from '../model/routes.js'
import { FeedbackPage } from './CommunicationPage.jsx'
import { AdminPage } from './AdminPage.jsx'
import { LiveAccountPage } from './LiveAccountPage.jsx'
import { PasswordResetPage } from './PasswordResetPage.jsx'
import { liveScreens } from '../model/useLiveAccount.js'
import styles from './AccountFlow.module.css'

const accountHeadings = {
  onboarding: ['Chọn nhịp học của bạn', 'Bắt đầu từ nơi bạn thấy thoải mái. Bạn có thể đổi các lựa chọn sau.'],
  profile: ['Hồ sơ & cài đặt', 'Quản lý thông tin, bảo mật và dữ liệu tài khoản.'],
  'change-password': ['Đổi mật khẩu', 'Cập nhật mật khẩu tài khoản Komorebi.'],
  notifications: ['Những điều mới dành cho bạn', 'Thông báo cá nhân. Quyền truy cập nội dung được kiểm lại khi mở.'],
  admin: ['Quản lý tài khoản', 'Xem tài khoản, trạng thái và khóa tạm trong dữ liệu mẫu.'],
  audit: ['Nhật ký quản trị', 'Xem người thực hiện, thời điểm, đối tượng và lý do trong nhật ký mẫu.'],
}

export function AccountFlowPage(props) {
  const { role, screen, href } = props
  const route = findAccountRoute(screen, role)
  if (!route) return <AsyncState state="forbidden" action={<a href={href()}>Về trang vai trò</a>} />
  if (screen === 'recover') return <PasswordResetPage href={href} />
  if (screen === 'login' || screen === 'register') return <LiveAccountPage {...props} />

  const live = liveScreens.includes(screen)
  const Page = live ? LiveAccountPage
    : ['feedback','feedback-inbox'].includes(screen) ? FeedbackPage : AdminPage
  const [title, description] = accountHeadings[screen] ?? [route.label, 'Dùng thông tin mẫu để thử luồng tài khoản.']
  return <div className={styles.flow}>
    <header className={styles.heading}><h1>{title}</h1><p>{description}</p></header>
    {screen !== 'onboarding' && <nav className={styles.tabs} aria-label="Mục tài khoản">
      {listAccountRoutes(role, screen).map(({ id,label }) => <a className={styles.tab} aria-current={id === screen ? 'page' : undefined} key={id} href={href('account',id)}>{label}</a>)}
    </nav>}
    <Page {...props} />
  </div>
}
