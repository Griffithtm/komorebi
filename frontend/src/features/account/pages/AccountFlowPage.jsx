import { AsyncState } from '../../../shared/ui/index.js'
import { findAccountRoute } from '../model/routes.js'
import { AccountPrivacyPage } from './AccountPrivacyPage.jsx'
import { AdminAccountsPage } from './AdminAccountsPage.jsx'
import { AdminCsvImportPage } from './AdminCsvImportPage.jsx'
import { AdminDashboardPage } from './AdminDashboardPage.jsx'
import { AuditLogPage } from './AuditLogPage.jsx'
import { LiveAccountPage } from './LiveAccountPage.jsx'
import { NotificationsPage } from './NotificationsPage.jsx'
import { PasswordResetPage } from './PasswordResetPage.jsx'
import { liveScreens } from '../model/useLiveAccount.js'
import styles from './AccountFlow.module.css'

const accountHeadings = {
  onboarding: ['Chọn nhịp học của bạn', 'Bắt đầu từ nơi bạn thấy thoải mái. Bạn có thể đổi các lựa chọn sau.'],
  profile: ['Hồ sơ & cài đặt', 'Quản lý thông tin, ảnh đại diện, cài đặt học và dữ liệu cá nhân.'],
  privacy: ['Dữ liệu & Quyền riêng tư', 'Xem thống kê dữ liệu học tập, sao lưu JSON/CSV và quản lý yêu cầu xóa tài khoản 30 ngày.'],
  'change-password': ['Đổi mật khẩu', 'Cập nhật hoặc thiết lập mật khẩu cho tài khoản Komorebi.'],
  notifications: ['Thông báo', 'Theo dõi thông báo hệ thống, lọc theo sự kiện của vai trò và đánh dấu đã đọc.'],
  admin: ['Quản lý tài khoản', 'Tìm kiếm, lọc 5 nhóm bảo mật, thao tác hàng loạt và quản lý trạng thái tài khoản.'],
  import: ['Nhập Biên tập viên từ Excel/CSV', 'Tải tệp .csv, chỉnh sửa trực tiếp từng dòng, kiểm tra trùng email rồi xác nhận tạo hàng loạt.'],
  audit: ['Nhật ký thao tác', 'Tra cứu lịch sử thao tác quản trị chỉ đọc theo BR-34 (lưu 180 ngày).'],
}

export function AccountFlowPage(props) {
  const { role, screen, href } = props
  const route = findAccountRoute(screen, role)
  if (!route) return <AsyncState state="forbidden" action={<a href={href()}>Về trang vai trò</a>} />
  if (screen === 'recover') return <PasswordResetPage href={href} />
  if (screen === 'login' || screen === 'register') return <LiveAccountPage {...props} />
  if (screen === 'dashboard') return <AdminDashboardPage href={href} />

  const Page = liveScreens.includes(screen) ? LiveAccountPage
    : screen === 'privacy' ? AccountPrivacyPage
      : screen === 'notifications' ? NotificationsPage
        : screen === 'admin' ? AdminAccountsPage
          : screen === 'import' ? AdminCsvImportPage
            : AuditLogPage

  const [title, description] = accountHeadings[screen] ?? [route.label, 'Quản lý thông tin tài khoản.']
  return <div className={styles.flow}>
    <header className={styles.heading}><h1>{title}</h1><p>{description}</p></header>
    <Page {...props} />
  </div>
}
