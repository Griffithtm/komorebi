import { useEffect, useRef, useState } from 'react'
import {
  confirmDeleteAccount, defaultProfile, mutateAccountDemo, publishDemoNotice,
  setDemoSession, userForRole,
} from './accountDemo.js'
import { dashboardHref } from './routes.js'
import { useAccountDemo } from './useAccountDemo.js'

function downloadPreviewFile(data, filename) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function useProfilePreview(role, screen, href, hasActiveTeacherClasses = true) {
  const data = useAccountDemo()
  const user = userForRole(data, role)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [deleting, setDeleting] = useState(false)
  const [avatar, setAvatar] = useState('')
  const avatarRequest = useRef(0)

  useEffect(() => {
    return () => { if (avatar) URL.revokeObjectURL(avatar) }
  }, [avatar])

  useEffect(() => () => {
    avatarRequest.current += 1
  }, [])

  function submit(event) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const name = String(fields.get('name') ?? '').trim()
    const goal = Number(fields.get('goal'))
    const level = fields.get('level')
    if (!name || !Number.isInteger(goal) || goal < 1 || goal > 20 || !['Nhập môn','N5','N4'].includes(level)) {
      setError('Kiểm tra họ tên, cấp và mục tiêu từ 1 đến 20.')
      return
    }
    mutateAccountDemo((state) => {
      const account = userForRole(state, role)
      if (!account) return
      account.name = name
      account.profile = { level, goal }
      for (const key of ['furigana', 'hanViet', 'crossedGrid', 'strokeHints', 'audio']) {
        account.profile[key] = fields.has(key)
      }
    })
    setError('')
    setMessage('Đã lưu cài đặt mẫu.')
    if (screen === 'onboarding') window.location.assign(dashboardHref(href, role))
  }

  async function showAvatar(event) {
    const sequence = ++avatarRequest.current
    const file = event.currentTarget.files?.[0]
    if (!file) {
      setAvatar('')
      return
    }
    if (!['image/png', 'image/jpeg'].includes(file.type) || file.size > 2 * 1024 * 1024) {
      setError('Ảnh mẫu phải là JPG hoặc PNG, tối đa 2 MB.')
      return
    }
    try {
      const bytes = new Uint8Array(await file.slice(0, 8).arrayBuffer())
      if (sequence !== avatarRequest.current) return
      const png = [137, 80, 78, 71, 13, 10, 26, 10].every((byte, index) => bytes[index] === byte)
      const jpg = bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255
      if (!(file.type === 'image/png' ? png : jpg)) {
        setError('Nội dung tệp không khớp định dạng ảnh.')
        return
      }
      setAvatar(URL.createObjectURL(file))
      setError('')
      setMessage('Đã xem trước ảnh trong tab này.')
    } catch {
      if (sequence === avatarRequest.current) setError('Không đọc được ảnh mẫu.')
    }
  }

  function exportSettings() {
    if (!user) return
    downloadPreviewFile({ role: user.role, profile: user.profile }, 'komorebi-du-lieu-mau.json')
    setMessage('Đã tạo tệp JSON chứa cài đặt mẫu.')
  }

  function deleteAccount() {
    const result = confirmDeleteAccount(role, !hasActiveTeacherClasses)
    setDeleting(false)
    if (result.error) {
      setError(result.error)
      return
    }
    setDemoSession(null)
    window.location.assign(href('account', 'login', 'guest'))
  }

  function logout() {
    setDemoSession(null)
    window.location.assign(href('account', 'login', 'guest'))
  }

  return {
    user, profile: user?.profile ?? defaultProfile, avatar, message, error, deleting, setDeleting,
    showAvatar, submit, exportSettings, deleteAccount, logout,
  }
}

export function useNotificationsPreview(role) {
  const data = useAccountDemo()
  const reader = userForRole(data, role)?.id ?? role
  const items = data.notifications.filter((item) => item.audience.includes(role))

  function markRead(id) {
    mutateAccountDemo((state) => {
      for (const item of state.notifications) {
        if ((id === null || item.id === id) && item.audience.includes(role) && !item.readBy.includes(reader)) item.readBy.push(reader)
      }
    })
  }

  return {
    items: items.map((item) => ({ ...item, read: item.readBy.includes(reader) })),
    markRead,
  }
}

export const feedbackStates = { OPEN: 'Chờ xử lý', RESOLVED: 'Đã xử lý', DISMISSED: 'Không xử lý' }

export function useFeedbackPreview(role, notify = publishDemoNotice) {
  const data = useAccountDemo()
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [filter, setFilter] = useState('OPEN')
  const [selectedId, setSelectedId] = useState('')
  const activeUserId = userForRole(data, role)?.id

  function submit(event) {
    event.preventDefault()
    const form = event.currentTarget
    const values = new FormData(form)
    const subject = String(values.get('subject') ?? '').trim()
    const body = String(values.get('body') ?? '').trim()
    if (!subject || !body) return setError('Nhập tiêu đề và nội dung góp ý mẫu.')
    mutateAccountDemo((state) => {
      state.feedback.unshift({
        id: crypto.randomUUID(), subject, body, sender: activeUserId,
        role, at: new Date().toISOString(), status: 'OPEN',
      })
    })
    form.reset()
    setError('')
    setMessage('Đã ghi góp ý vào hộp thư mẫu.')
  }

  function resolve(event) {
    event.preventDefault()
    const values = new FormData(event.currentTarget)
    const status = values.get('feedback-status')
    const reason = String(values.get('reason') ?? '').trim()
    if (!['RESOLVED', 'DISMISSED'].includes(status) || !reason) return setError('Chọn kết quả và nhập phản hồi.')
    const item = mutateAccountDemo((state) => {
      const found = state.feedback.find((entry) => entry.id === selectedId && entry.status === 'OPEN')
      if (found) Object.assign(found, { status, reason })
      return found
    })
    if (!item) return setError('Góp ý không còn ở trạng thái chờ.')
    notify({ message: 'Góp ý “' + item.subject + '” đã được xử lý.', audience: item.role })
    setSelectedId('')
    setError('')
    setMessage('Đã cập nhật góp ý mẫu.')
  }

  function select(id) {
    setSelectedId(id)
    setError('')
  }

  return {
    items: data.feedback.filter((item) => role === 'content-manager'
      ? (filter === 'all' || item.status === filter)
      : (item.sender ? item.sender === activeUserId : item.role === role)),
    selected: data.feedback.find((item) => item.id === selectedId),
    message, error, filter, setFilter, select, submit, resolve,
  }
}
