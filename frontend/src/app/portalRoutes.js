import { roles } from './roles.js'

const accountGuest = [['Đăng nhập', 'account', 'login'], ['Đăng ký', 'account', 'register'], ['Quên mật khẩu', 'account', 'recover']]
const accountUser = [['Hồ sơ', 'account', 'profile'], ['Đổi mật khẩu', 'account', 'change-password'], ['Thông báo', 'account', 'notifications']]
const accountLearnerTeacher = [...accountUser, ['Dữ liệu & Quyền riêng tư', 'account', 'privacy']]
const study = [
  ['Bảng kana', 'practice', 'kana'], ['Luyện viết', 'practice', 'writing'], ['Quiz', 'practice', 'quiz'],
  ['Ôn hôm nay', 'practice', 'review'], ['Ngữ pháp', 'practice', 'grammar'], ['Tiến độ', 'practice', 'progress'],
  ['Phát âm', 'practice', 'pronunciation'], ['Trò chơi kana', 'practice', 'game'],
]
const resources = [
  ['Từ điển', 'dictionary', 'search'], ['Chủ đề', 'dictionary', 'topics'],
  ['Giáo viên', 'classes', 'teachers'], ['Nguồn dữ liệu', 'dictionary', 'credits'], ['Tài nguyên', 'dictionary', 'resources'],
]
const exams = [['Kho đề JLPT', 'exams', 'catalog'], ['Lịch sử làm đề', 'exams', 'history']]
const group = (label, items) => ({ label, items: items.map(([name, flow, screen]) => ({ name, flow, screen })) })

export function isPortalItemCurrent(item, flow, screen) {
  return item.flow === flow && item.screen === screen
}

export const portalNavigation = {
  guest: [
    group('Học thử', [study[0], study[1], study[6], resources[0], resources[2], resources[3], resources[4]]),
    group('Tài khoản', accountGuest),
  ],
  learner: [
    group('Học tập', study),
    group('Tra cứu', resources),
    group('Thi và lớp học', [...exams, ['Lớp của tôi', 'classes', 'roster'], ['Bài được giao', 'classes', 'assignments'], ['Đơn giáo viên', 'classes', 'application']]),
    group('Tài khoản', accountLearnerTeacher),
  ],
  teacher: [
    group('Giảng dạy', [['Tổng quan lớp', 'classes', 'dashboard'], ['Lớp và thành viên', 'classes', 'roster'], ['Giao bài', 'classes', 'assignments'], ['Bảng điểm', 'classes', 'gradebook'], ['Đấu nhóm', 'classes', 'game']]),
    group('Học tập', [...study, ...exams]),
    group('Tra cứu', resources),
    group('Tài khoản', accountLearnerTeacher),
  ],
  'content-manager': [
    group('Biên tập', [['Tổng quan', 'dictionary', 'dashboard'], ['Mục từ', 'dictionary', 'editor'], ['Nhập dữ liệu', 'dictionary', 'import'], resources[1], ['Tài nguyên', 'dictionary', 'resources'], ['Báo lỗi từ điển', 'dictionary', 'reports']]),
    group('Ngữ pháp và đề', [['Soạn ngữ pháp', 'exams', 'grammar-editor'], ['Ngân hàng câu hỏi', 'exams', 'question-bank'], ['Bộ đề', 'exams', 'exam-editor']]),
    group('Tài khoản', accountUser),
  ],
  admin: [
    group('Quản trị', [['Dashboard quản trị', 'account', 'dashboard'], ['Quản lý tài khoản', 'account', 'admin'], ['Nhập Biên tập viên', 'account', 'import'], ['Xét đơn giáo viên', 'account', 'teacher-requests'], ['Quản lý giáo viên', 'classes', 'manage-teachers'], ['Nhật ký', 'account', 'audit']]),
    group('Nội dung', [['Hậu kiểm', 'exams', 'moderation'], ['Báo lỗi nội dung', 'dictionary', 'reports']]),
    group('Tài khoản', accountUser),
  ],
}

export function portalHref(role, flow, screen) {
  if (!flow) return role === 'guest' ? '/' : '/' + role
  return [role, flow, screen].filter(Boolean).map(encodeURIComponent).reduce((url, segment) => url + '/' + segment, '')
}

export function parsePortalRoute(pathname) {
  const parts = pathname.split('/').filter(Boolean)
  const [roleId = 'guest', flow, requestedScreen] = parts
  const role = roles.find(({ theme }) => theme === roleId)
  if (!role || parts.length > 3) return null
  const matches = portalNavigation[roleId].flatMap(({ items }) => items).filter((item) => item.flow === flow)
  const screen = requestedScreen ?? matches[0]?.screen
  const additional = roleId === 'learner' && flow === 'account' && screen === 'onboarding' ||
    ['learner','teacher'].includes(roleId) && flow === 'exams' && screen === 'attempt' ||
    roleId === 'learner' && flow === 'dictionary' && screen === 'reports'
  return { role, flow, screen, permitted: !flow || additional || matches.some((item) => item.screen === screen) }
}

export function isRoleWorkspace(roleId) {
  return Object.hasOwn(portalNavigation, roleId)
}
