import { useEffect, useState } from 'react'
import {
  deactivateAccount, getAdminAccountDetail,
  importContentManagersCsv, listAdminAccounts, reactivateAccount, unlockAccount,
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

  const [actionDialog, setActionDialog] = useState(null)
  const [mutationPending, setMutationPending] = useState(false)
  const [mutationError, setMutationError] = useState('')
  const [notice, setNotice] = useState('')
  const [importPending, setImportPending] = useState(false)
  const [importError, setImportError] = useState('')
  const [importErrors, setImportErrors] = useState([])
  const [importPreview, setImportPreview] = useState(null)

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

  function downloadCsvTemplate() {
    const csv = '\uFEFFfull_name,email,temporary_password\r\nBiên tập viên Mẫu 1,cm.mau1@komorebi.local,Komorebi123!\r\nBiên tập viên Mẫu 2,cm.mau2@komorebi.local,Komorebi123!\r\n'
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'komorebi-content-managers-template.csv'
    link.click()
    URL.revokeObjectURL(url)
  }

  async function previewCsv(event) {
    const file = event.currentTarget.files?.[0]
    event.currentTarget.value = ''
    if (!file) return
    setImportPending(true)
    setImportError('')
    setImportErrors([])
    setNotice('')
    try {
      const preview = await importContentManagersCsv(file, true)
      setImportPreview({ file, ...preview })
    } catch (error) {
      setImportError(error.message || 'Không thể kiểm tra tệp CSV.')
      setImportErrors(Array.isArray(error.errors) ? error.errors : [])
    } finally {
      setImportPending(false)
    }
  }

  async function confirmImportCsv() {
    if (!importPreview?.file || !importPreview.can_import) return
    setImportPending(true)
    setImportError('')
    setImportErrors([])
    setNotice('')
    try {
      const result = await importContentManagersCsv(importPreview.file, false)
      setImportPreview(null)
      const ignored = (result.skipped_count ?? 0) + (result.error_count ?? 0)
      setNotice(
        ignored > 0
          ? `Đã tạo ${result.created_count} Biên tập viên, bỏ qua ${ignored} dòng (trùng hoặc không hợp lệ).`
          : `Đã tạo ${result.created_count} tài khoản Biên tập viên từ tệp CSV (bắt buộc đổi mật khẩu lần đầu).`,
      )
      setReload((n) => n + 1)
    } catch (error) {
      setImportPreview(null)
      setImportError(error.message || 'Không thể nhập tệp CSV.')
      setImportErrors(Array.isArray(error.errors) ? error.errors : [])
    } finally {
      setImportPending(false)
    }
  }

  const totalPages = Math.max(1, Math.ceil((listState?.total ?? 0) / (listState?.page_size ?? 12)))

  return {
    query, accountType, status, lockedOnly, page, totalPages,
    listState, failure, selectedId, detail, detailLoading, detailError,
    actionDialog, mutationPending, mutationError, notice,
    importPending, importError, importErrors, importPreview,
    setQuery: updateFilter(setQuery),
    setAccountType: updateFilter(setAccountType),
    setStatus: updateFilter(setStatus),
    setLockedOnly: updateFilter(setLockedOnly),
    setPage, setSelectedId, clearFilters,
    refresh: () => setReload((n) => n + 1),
    openAction: (kind, user) => { setMutationError(''); setActionDialog({ kind, user }) },
    closeAction: () => { setMutationError(''); setActionDialog(null) },
    closeImportPreview: () => setImportPreview(null),
    submitAction, downloadCsvTemplate, previewCsv, confirmImportCsv,
  }
}
