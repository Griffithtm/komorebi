import { useState } from 'react'
import { appendAudit, isSampleEmail, mutateAccountDemo, normalizeEmail, roleLabels } from './accountDemo.js'
import { useAccountDemo } from './useAccountDemo.js'

export function useAdminPreview(getTeacherRequests, onTeacherDecision, onNotice) {
  const state = useAccountDemo()
  const [filter, setFilter] = useState({ query:'', role:'' })
  const [message, setMessage] = useState('')
  const [, refresh] = useState(0)
  const users = state.users.filter((user) => (!filter.role || user.role === filter.role) &&
    (user.name + ' ' + user.email + ' ' + (roleLabels[user.role] || '')).toLowerCase().includes(filter.query.toLowerCase()))
  const applications = getTeacherRequests?.() ?? []
  function create(event) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const name = String(data.get('name')).trim()
    const email = normalizeEmail(data.get('email'))
    const role = data.get('role')
    if (!name || !isSampleEmail(email) || !['admin', 'content-manager'].includes(role)) return setMessage('Nhập tên và email mẫu thuộc komorebi.test.')
    if (state.users.some((user) => user.email === email)) return setMessage('Email mẫu đã được dùng.')
    mutateAccountDemo((current) => {
      current.users.push({ id: crypto.randomUUID(), name, email, role, status: 'ACTIVE', firstLogin: true, failed: 0, lockedUntil: 0, profile: {} })
      appendAudit(current, 'Tạo tài khoản', name, '')
    })
    event.currentTarget.reset()
    setMessage('Đã tạo tài khoản mẫu. Mật khẩu ban đầu của demo là Komorebi01.')
  }
  function changeStatus(user, action) {
    const activeAdmins = state.users.filter((entry) => entry.role === 'admin' && entry.status === 'ACTIVE')
    if (action === 'disable' && (user.id === 'admin-1' || user.role === 'admin' && activeAdmins.length <= 1)) {
      return setMessage('Không thể vô hiệu hóa Admin đang dùng hoặc Admin hoạt động cuối.')
    }
    mutateAccountDemo((current) => {
      const entry = current.users.find(({ id }) => user.id === id)
      if (action === 'unlock') { entry.lockedUntil = 0; entry.failed = 0 }
      else entry.status = action === 'disable' ? 'INACTIVE' : 'ACTIVE'
      appendAudit(current, action === 'unlock' ? 'Mở khóa' : action === 'disable' ? 'Vô hiệu hóa' : 'Kích hoạt', user.name, '')
    })
    setMessage('Đã cập nhật tài khoản mẫu.')
  }
  function review(event, id, decision) {
    event.preventDefault()
    const reason = String(new FormData(event.currentTarget).get('reason') ?? '').trim()
    if (decision === 'REJECTED' && !reason) return setMessage('Cần ghi lý do từ chối.')
    if (!onTeacherDecision?.(id, decision, reason)) return setMessage('Đơn mẫu không còn ở trạng thái chờ duyệt.')
    mutateAccountDemo((current) => appendAudit(current, decision === 'APPROVED' ? 'Duyệt đơn' : 'Từ chối đơn', id, reason))
    onNotice?.({ audience: 'learner', message: decision === 'APPROVED' ? 'Đơn giáo viên mẫu đã được duyệt.' : 'Đơn giáo viên mẫu bị từ chối: ' + reason })
    setMessage('Đã xử lý đơn mẫu.')
    refresh((count) => count + 1)
  }
  return {
    users, audit: state.audit, applications, message, create, changeStatus, review,
    query: filter.query, role: filter.role,
    changeQuery: (event) => setFilter({ ...filter, query: event.target.value }),
    changeRole: (event) => setFilter({ ...filter, role: event.target.value }),
  }
}
