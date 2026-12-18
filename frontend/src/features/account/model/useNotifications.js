import { useEffect, useState } from 'react'
import { getAccount, listNotifications, readAllNotifications, readNotification } from '../api/accountApi.js'

export const notificationEventLabels = {
  APPLICATION_APPROVED: 'Đơn giáo viên được duyệt',
  APPLICATION_REJECTED: 'Đơn giáo viên bị từ chối',
  TEACHER_SUSPENDED: 'Tạm ngưng quyền giáo viên',
  TEACHER_RESTORED: 'Khôi phục quyền giáo viên',
  CONTENT_TAKEN_DOWN: 'Nội dung bị gỡ',
  CONTENT_RESTORED: 'Nội dung được khôi phục',
  ASSIGNED_EXAM_TAKEN_DOWN: 'Đề trong bài giao bị gỡ',
  REPORT_HANDLED: 'Báo lỗi đã xử lý',
  ASSIGNMENT_CREATED: 'Bài giao mới',
  ASSIGNMENT_DUE_SOON: 'Bài giao sắp hết hạn',
  REMOVED_FROM_CLASS: 'Bị xóa khỏi lớp',
}

export function useNotifications() {
  const [unreadOnly, setUnreadOnly] = useState(false)
  const [eventType, setEventType] = useState('')
  const [search, setSearch] = useState('')
  const [items, setItems] = useState(null)
  const [failure, setFailure] = useState(null)
  const [success, setSuccess] = useState('')
  const [pending, setPending] = useState(false)
  const [reload, setReload] = useState(0)
  const [isTeacher, setIsTeacher] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    getAccount(controller.signal).then(
      (account) => { if (!controller.signal.aborted) setIsTeacher(Boolean(account?.is_teacher)) },
      () => {},
    )
    return () => controller.abort()
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    setFailure(null)
    listNotifications({ unread_only: unreadOnly || undefined, event_type: eventType || undefined }, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setItems(data)
      })
      .catch((error) => {
        if (!controller.signal.aborted) setFailure(error)
      })
    return () => controller.abort()
  }, [unreadOnly, eventType, reload])

  function refresh() {
    setItems(null)
    setFailure(null)
    setReload((n) => n + 1)
  }

  async function run(action, message) {
    setPending(true)
    setFailure(null)
    setSuccess('')
    try {
      await action()
      setSuccess(message)
      setReload((n) => n + 1)
      globalThis.dispatchEvent?.(new Event('komorebi:account-updated'))
    } catch (error) {
      setFailure(error)
    } finally {
      setPending(false)
    }
  }

  async function openNotification(note, targetHref) {
    if (!note.read_at) {
      try {
        await readNotification(note.notification_id)
        globalThis.dispatchEvent?.(new Event('komorebi:account-updated'))
      } catch {
        // Bỏ qua lỗi tạm để vẫn điều hướng tới nội dung
      }
    }
    globalThis.location.assign(targetHref)
  }

  const unreadCount = (items ?? []).filter((item) => !item.read_at).length

  return {
    items, failure, success, pending, unreadOnly, eventType, search, unreadCount, isTeacher,
    setUnreadOnly, setEventType, setSearch, refresh,
    clearFilters: () => {
      setUnreadOnly(false)
      setEventType('')
      setSearch('')
    },
    markRead: (id) => run(() => readNotification(id), 'Đã đánh dấu đã đọc.'),
    markAllRead: () => run(() => readAllNotifications(), 'Đã đánh dấu tất cả thông báo đã đọc.'),
    openNotification,
  }
}
