import { useEffect, useState } from 'react'
import {
  createStaffAccount, deactivateAccount, getAdminAccountDetail,
  listAdminAccounts, reactivateAccount, unlockAccount,
} from '../api/adminApi.js'

export const accountTypeLabels = {
  LEARNER: 'Học viên',
  CONTENT_MANAGER: 'Biên tập viên',
  ADMIN: 'Quản trị viên',
}

export const accountStatusLabels = {
  ACTIVE: 'Hoạt động',
  INACTIVE: 'Vô hiệu hóa',
  PENDING_DELETION: 'Chờ xóa (30 ngày)',
  DELETED: 'Đã xóa',
}

export function isTemporarilyLocked(user) {
  return Boolean(user?.locked_until && Date.parse(user.locked_until) > Date.now())
}

export function useAdminAccounts() {
  const [query, setQuery] = useState('')
  const [accountType, setAccountType] = useState('')
  const [status, setStatus] = useState('')
  const [lockedOnly, setLockedOnly] = useState(false)
  const [page, setPage] = useState(1)
  const [listState, setListState] = useState(null)
  const [failure, setFailure] = useState(null)
  const [reload, setReload] = useState(0)

  const [selectedId, setSelectedId] = useState('')
  const [detail, setDetail] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailError, setDetailError] = useState(null)

  const [createOpen, setCreateOpen] = useState(false)
  const [actionDialog, setActionDialog] = useState(null)
  const [mutationPending, setMutationPending] = useState(false)
  const [mutationError, setMutationError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    setFailure(null)
    listAdminAccounts({
      q: query || undefined,
      account_type: accountType || undefined,
      status: status || undefined,
      locked_only: lockedOnly || undefined,
      page,
      page_size: 10,
    }, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setListState(data)
      })
      .catch((error) => {
        if (!controller.signal.aborted) setFailure(error)
      })
    return () => controller.abort()
  }, [query, accountType, status, lockedOnly, page, reload])

  useEffect(() => {
    if (!selectedId) {
      setDetail(null)
      setDetailError(null)
      return undefined
    }
    const controller = new AbortController()
    setDetailLoading(true)
    setDetailError(null)
    getAdminAccountDetail(selectedId, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setDetail(data)
      })
      .catch((error) => {
        if (!controller.signal.aborted) setDetailError(error)
      })
      .finally(() => {
        if (!controller.signal.aborted) setDetailLoading(false)
      })
    return () => controller.abort()
  }, [selectedId, reload])

  function updateFilter(setter) {
    return (value) => {
      setter(value)
      setPage(1)
    }
  }

  function clearFilters() {
    setQuery('')
    setAccountType('')
    setStatus('')
    setLockedOnly(false)
    setPage(1)
  }

  async function submitCreate(event) {
    event.preventDefault()
    const form = event.currentTarget
    const fields = Object.fromEntries(new FormData(form))
    setMutationPending(true)
    setMutationError('')
    setNotice('')
    try {
      const created = await createStaffAccount(fields)
      form.reset()
      setCreateOpen(false)
      setSelectedId(created.user_id)
      setNotice(`Đã tạo tài khoản ${created.full_name}. Nhân sự cần đổi mật khẩu ở lần đăng nhập đầu tiên.`)
      setReload((n) => n + 1)
    } catch (error) {
      setMutationError(error.message)
    } finally {
      setMutationPending(false)
    }
  }

  async function submitAction(event) {
    event.preventDefault()
    if (!actionDialog) return
    const reason = String(new FormData(event.currentTarget).get('reason') ?? '').trim()
    setMutationPending(true)
    setMutationError('')
    setNotice('')
    try {
      if (actionDialog.kind === 'deactivate') {
        await deactivateAccount(actionDialog.user.user_id, reason)
        setNotice(`Đã vô hiệu hóa tài khoản ${actionDialog.user.full_name} và ghi nhật ký.`)
      } else if (actionDialog.kind === 'reactivate') {
        await reactivateAccount(actionDialog.user.user_id, reason)
        setNotice(`Đã kích hoạt lại tài khoản ${actionDialog.user.full_name} và ghi nhật ký.`)
      } else {
        await unlockAccount(actionDialog.user.user_id, reason)
        setNotice(`Đã mở khóa tạm cho tài khoản ${actionDialog.user.full_name} và ghi nhật ký.`)
      }
      setActionDialog(null)
      setReload((n) => n + 1)
    } catch (error) {
      setMutationError(error.message)
    } finally {
      setMutationPending(false)
    }
  }

  const totalPages = Math.max(1, Math.ceil((listState?.total ?? 0) / (listState?.page_size ?? 10)))

  return {
    query, accountType, status, lockedOnly, page, totalPages,
    listState, failure, selectedId, detail, detailLoading, detailError,
    createOpen, actionDialog, mutationPending, mutationError, notice,
    setQuery: updateFilter(setQuery),
    setAccountType: updateFilter(setAccountType),
    setStatus: updateFilter(setStatus),
    setLockedOnly: updateFilter(setLockedOnly),
    setPage, setSelectedId, clearFilters,
    refresh: () => setReload((n) => n + 1),
    openCreate: () => { setMutationError(''); setCreateOpen(true) },
    closeCreate: () => { setMutationError(''); setCreateOpen(false) },
    openAction: (kind, user) => { setMutationError(''); setActionDialog({ kind, user }) },
    closeAction: () => { setMutationError(''); setActionDialog(null) },
    submitCreate, submitAction,
  }
}
