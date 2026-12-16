import { useEffect, useState } from 'react'
import { getAuditLogDetail, listAuditLogs } from '../api/adminApi.js'

export const auditActionLabels = {
  CREATE_ACCOUNT: 'Tạo tài khoản nhân sự',
  DEACTIVATE: 'Vô hiệu hóa tài khoản',
  REACTIVATE: 'Kích hoạt lại tài khoản',
  UNLOCK: 'Mở khóa tạm thời',
  APPROVE: 'Duyệt đơn giáo viên',
  REJECT: 'Từ chối đơn giáo viên',
  SUSPEND: 'Tạm ngưng giáo viên',
  RESTORE: 'Khôi phục giáo viên / nội dung',
  PUBLISH: 'Xuất bản nội dung',
  MARK_REVIEWED: 'Đánh dấu đã hậu kiểm',
  TAKE_DOWN: 'Gỡ nội dung',
  ARCHIVE: 'Lưu trữ nội dung',
}

export function useAuditLogs() {
  const [actor, setActor] = useState('')
  const [action, setAction] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [page, setPage] = useState(1)
  const [state, setState] = useState(null)
  const [failure, setFailure] = useState(null)
  const [reload, setReload] = useState(0)
  const [selected, setSelected] = useState(null)

  const invalidRange = Boolean(from && to && from > to)

  useEffect(() => {
    if (invalidRange) return undefined
    const controller = new AbortController()
    setFailure(null)
    listAuditLogs({
      actor: actor || undefined,
      action: action || undefined,
      from: from || undefined,
      to: to || undefined,
      page,
      page_size: 10,
    }, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setState(data)
      })
      .catch((error) => {
        if (!controller.signal.aborted) setFailure(error)
      })
    return () => controller.abort()
  }, [actor, action, from, to, page, reload, invalidRange])

  function update(setter) {
    return (value) => {
      setter(value)
      setPage(1)
    }
  }

  async function openDetail(id) {
    try {
      setSelected(await getAuditLogDetail(id))
    } catch (error) {
      setFailure(error)
    }
  }

  const totalPages = Math.max(1, Math.ceil((state?.total ?? 0) / (state?.page_size ?? 10)))

  return {
    actor, action, from, to, page, totalPages, state, failure, selected, invalidRange,
    setActor: update(setActor),
    setAction: update(setAction),
    setFrom: update(setFrom),
    setTo: update(setTo),
    setPage, openDetail,
    closeDetail: () => setSelected(null),
    clearFilters: () => {
      setActor('')
      setAction('')
      setFrom('')
      setTo('')
      setPage(1)
    },
    refresh: () => setReload((n) => n + 1),
  }
}
