export const roles = [
  { path: '/', theme: 'guest', name: 'Khách', description: 'Khám phá nội dung học tiếng Nhật JLPT N5–N4.' },
  { path: '/preview/learner', theme: 'learner', name: 'Học viên', description: 'Không gian dành cho học tập, ôn luyện và theo dõi tiến độ.' },
  { path: '/preview/teacher', theme: 'teacher', name: 'Giáo viên', description: 'Không gian dành cho quản lý lớp và theo dõi bài giao.' },
  { path: '/preview/content-manager', theme: 'content-manager', name: 'Biên tập viên', description: 'Không gian dành cho biên soạn và quản lý nội dung học.' },
  { path: '/preview/admin', theme: 'admin', name: 'Quản trị viên', description: 'Không gian dành cho quản lý tài khoản và hậu kiểm nội dung.' },
]

export function findRole(pathname) {
  const path = pathname.replace(/\/+$/, '') || '/'
  return roles.find((role) => role.path === path)
}
