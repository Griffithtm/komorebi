import { roleLabels } from './accountDemo.js'

const members = Object.keys(roleLabels).filter((role) => role !== 'guest')

const routes = [
  { id: 'login', label: 'Đăng nhập', roles: ['guest'] },
  { id: 'register', label: 'Đăng ký', roles: ['guest'] },
  { id: 'recover', label: 'Quên mật khẩu', roles: ['guest'] },
  { id: 'onboarding', label: 'Thiết lập học tập', roles: ['learner'], hidden: true },
  { id: 'profile', label: 'Hồ sơ và cài đặt', roles: members },
  { id: 'privacy', label: 'Dữ liệu & Quyền riêng tư', roles: ['learner', 'teacher'] },
  { id: 'change-password', label: 'Đổi mật khẩu', roles: members },
  { id: 'notifications', label: 'Thông báo', roles: members },
  { id: 'dashboard', label: 'Dashboard Admin', roles: ['admin'] },
  { id: 'admin', label: 'Quản lý tài khoản', roles: ['admin'] },
  { id: 'import', label: 'Nhập Biên tập viên (.csv)', roles: ['admin'] },
  { id: 'teacher-requests', label: 'Đơn giáo viên', roles: ['admin'] },
  { id: 'audit', label: 'Nhật ký thao tác', roles: ['admin'] },
]

export function findAccountRoute(screen, role) {
  return routes.find((route) => route.id === screen && route.roles.includes(role))
}

export function listAccountRoutes(role, activeScreen) {
  return routes.filter((item) => item.roles.includes(role) && (!item.hidden || item.id === activeScreen))
}

export function dashboardHref(href, role) {
  if (role === 'learner') return href('practice', 'progress', role)
  if (role === 'teacher') return href('classes', 'dashboard', role)
  if (role === 'content-manager') return href('dictionary', 'editor', role)
  return href('account', 'dashboard', 'admin')
}
