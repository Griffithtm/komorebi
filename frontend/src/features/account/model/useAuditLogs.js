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

function readInitialAuditFilters() {
  const qs = new URLSearchParams(globalThis.location?.search ?? '')
  return {
    actor: qs.get('actor') ?? '',
    action: qs.get('action') ?? '',
    targetUserId: qs.get('target_user_id') ?? '',
    from: qs.get('from') ?? '',
    to: qs.get('to') ?? '',
  }
}

export function useAuditLogs() {
  const [initial] = useState(readInitialAuditFilters)
  const [actor, setActor] = useState(initial.actor)
  const [action, setAction] = useState(initial.action)
  const [targetUserId, setTargetUserId] = useState(initial.targetUserId)
  const [from, setFrom] = useState(initial.from)
  const [to, setTo] = useState(initial.to)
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
      target_user_id: targetUserId || undefined,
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
  }, [actor, action, targetUserId, from, to, page, reload, invalidRange])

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
    actor, action, targetUserId, from, to, page, totalPages, state, failure, selected, invalidRange,
    setActor: update(setActor),
    setAction: update(setAction),
    setTargetUserId: update(setTargetUserId),
    setFrom: update(setFrom),
    setTo: update(setTo),
    setPage, openDetail,
    closeDetail: () => setSelected(null),
    clearFilters: () => {
      setActor('')
      setAction('')
      setTargetUserId('')
      setFrom('')
      setTo('')
      setPage(1)
    },
    refresh: () => setReload((n) => n + 1),
  }
}
