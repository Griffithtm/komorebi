import { useEffect, useState } from 'react'
import {
  deactivateAccount, getAdminAccountDetail,
  listAdminAccounts, reactivateAccount, unlockAccount,
} from '../api/adminApi.js'
import { collectAllPages, downloadCsv } from './csvExport.js'

export const accountTypeLabels = {
  LEARNER: 'Học viên',
  CONTENT_MANAGER: 'Biên tập viên',
  ADMIN: 'Quản trị viên',
}

export const accountStatusLabels = {
  ACTIVE: 'Hoạt động',
  INACTIVE: 'Vô hiệu hóa',
  FIRST_LOGIN: 'Chưa đổi MK lần đầu',
  PENDING_DELETION: 'Chờ xóa (30 ngày)',
  DELETED: 'Đã xóa',
}

export function isTemporarilyLocked(user) {
  return Boolean(user?.locked_until && Date.parse(user.locked_until) > Date.now())
}

export function getDeletionCountdown(requestedAt, nowMs = Date.now()) {
  if (!requestedAt) return { days: null, label: '—', urgent: false }
  const deadline = Date.parse(requestedAt) + 30 * 86_400_000
  const days = Math.max(0, Math.ceil((deadline - nowMs) / 86_400_000))
  return { days, label: days === 0 ? 'Đến hạn xóa' : `Còn ${days} ngày`, urgent: days <= 3 }
}

export function readInitialAccountFilters(search = globalThis.location?.search ?? '') {
  const qs = new URLSearchParams(search)
  const rawTab = qs.get('tab') ?? ''
  const rawStatus = qs.get('status') ?? ''
  let status = rawStatus
  if (rawTab === 'inactive') status = 'INACTIVE'
  else if (rawTab === 'first-login') status = 'FIRST_LOGIN'
  else if (rawTab === 'pending-deletion') status = 'PENDING_DELETION'
  else if (rawTab === 'locked') status = ''

  return {
    query: qs.get('q') ?? '',
    accountType: qs.get('account_type') ?? '',
    status,
    lockedOnly: rawTab === 'locked' || qs.get('locked_only') === 'true',
  }
}

export function buildAccountQueryParams({ query, accountType, status, lockedOnly, page, forExport = false }) {
  const params = {
    q: query || undefined,
    account_type: accountType || undefined,
    locked_only: lockedOnly || undefined,
  }
  if (status === 'FIRST_LOGIN') {
    params.status = 'ACTIVE'
    if (!forExport) {
      params.page = 1
      params.page_size = 50
    }
    return params
  }
  params.status = status || undefined
  if (!forExport) {
    params.page = page
    params.page_size = 10
  }
  return params
}

export function summarizeSelection(items = [], selectedIds = new Set()) {
  const selected = items.filter((u) => u.status !== 'DELETED' && selectedIds.has(u.user_id))
  return {
    selected,
    unlockable: selected.filter(isTemporarilyLocked),
    reactivatable: selected.filter((u) => u.status === 'INACTIVE'),
    deactivatable: selected.filter((u) => u.status === 'ACTIVE'),
  }
}

export function useAdminAccounts() {
  const [initial] = useState(readInitialAccountFilters)
  const [query, setQuery] = useState(initial.query)
  const [accountType, setAccountType] = useState(initial.accountType)
  const [status, setStatus] = useState(initial.status)
  const [lockedOnly, setLockedOnly] = useState(initial.lockedOnly)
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

  const [selectedIds, setSelectedIds] = useState(() => new Set())
  const [bulkDialog, setBulkDialog] = useState(null)
  const [bulkPending, setBulkPending] = useState(false)
  const [bulkReport, setBulkReport] = useState(null)
  const [exportingCsv, setExportingCsv] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    setFailure(null)
    const params = buildAccountQueryParams({ query, accountType, status, lockedOnly, page })
    listAdminAccounts(params, controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return
        if (status === 'FIRST_LOGIN') {
          // shortcut: lọc must_change_password trên 50 ACTIVE đầu vì API chưa có query riêng
          const items = (data?.items ?? []).filter((u) => u.must_change_password)
          setListState({ items, total: items.length, page: 1, page_size: 50 })
        } else {
          setListState(data)
        }
      })
      .catch((error) => { if (!controller.signal.aborted) setFailure(error) })
    return () => controller.abort()
  }, [query, accountType, status, lockedOnly, page, reload])

  useEffect(() => {
    setSelectedIds(new Set())
  }, [query, accountType, status, lockedOnly, page, reload])

  useEffect(() => {
    if (!selectedId) { setDetail(null); setDetailError(null); return undefined }
    const controller = new AbortController()
    const knownAccount = (listState?.items ?? []).find((u) => u.user_id === selectedId)
      ?? (detail?.account?.user_id === selectedId ? detail.account : null)
    setDetailLoading(true)
    setDetailError(null)
    getAdminAccountDetail(selectedId, controller.signal, knownAccount)
      .then((data) => { if (!controller.signal.aborted) setDetail(data) })
      .catch((error) => { if (!controller.signal.aborted) setDetailError(error) })
      .finally(() => { if (!controller.signal.aborted) setDetailLoading(false) })
    return () => controller.abort()
  }, [selectedId, reload])

  const updateFilter = (setter) => (value) => { setter(value); setPage(1) }

  function clearFilters() {
    setQuery(''); setAccountType(''); setStatus(''); setLockedOnly(false); setPage(1)
  }

  async function submitAction(event) {
    event.preventDefault()
    if (!actionDialog) return
    const reason = String(new FormData(event.currentTarget).get('reason') ?? '').trim()
    setMutationPending(true); setMutationError(''); setNotice('')
    try {
      if (actionDialog.kind === 'deactivate') {
        await deactivateAccount(actionDialog.user.user_id, reason)
        setNotice(`Đã vô hiệu hóa tài khoản ${actionDialog.user.full_name}.`)
      } else if (actionDialog.kind === 'reactivate') {
        await reactivateAccount(actionDialog.user.user_id, reason)
        setNotice(`Đã kích hoạt lại tài khoản ${actionDialog.user.full_name}.`)
      } else {
        await unlockAccount(actionDialog.user.user_id, reason)
        setNotice(`Đã mở khóa tạm cho tài khoản ${actionDialog.user.full_name}.`)
      }
      setActionDialog(null); setReload((n) => n + 1)
    } catch (error) {
      setMutationError(error.message)
    } finally {
      setMutationPending(false)
    }
  }

  const selectionSummary = summarizeSelection(listState?.items ?? [], selectedIds)

  function toggleSelect(userId) {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(userId)) next.delete(userId)
      else next.add(userId)
      return next
    })
  }

  function toggleSelectAll(selectableItems) {
    const ids = selectableItems.map((u) => u.user_id)
    setSelectedIds((prev) => (ids.length > 0 && ids.every((id) => prev.has(id)) ? new Set() : new Set(ids)))
  }

  async function runBatch(targets, runner) {
    setBulkPending(true); setBulkReport(null); setNotice('')
    let succeeded = 0
    const failures = []
    for (const user of targets) {
      try { await runner(user); succeeded++ }
      catch (error) { failures.push({ label: user.full_name || user.email || `#${user.user_id}`, message: error.message }) }
    }
    setBulkPending(false)
    return { succeeded, failures }
  }

  async function submitBulkAction(event) {
    event.preventDefault()
    if (!bulkDialog || !selectedIds.size) return
    const reason = String(new FormData(event.currentTarget).get('reason') ?? '').trim()
    const targets = bulkDialog.kind === 'deactivate' ? selectionSummary.deactivatable
      : bulkDialog.kind === 'reactivate' ? selectionSummary.reactivatable
        : selectionSummary.unlockable
    if (!targets.length) { setBulkDialog(null); return }
    const { succeeded, failures } = await runBatch(targets, (user) => {
      if (bulkDialog.kind === 'deactivate') return deactivateAccount(user.user_id, reason)
      if (bulkDialog.kind === 'reactivate') return reactivateAccount(user.user_id, reason)
      return unlockAccount(user.user_id, reason || 'Mở khóa hàng loạt')
    })
    setBulkDialog(null)
    setBulkReport({ total: targets.length, succeeded, failures })
    setNotice(`Hoàn tất thao tác hàng loạt: ${succeeded}/${targets.length}.`)
    setReload((n) => n + 1)
  }

  async function unlockAllLocked() {
    try {
      const lockedUsers = await collectAllPages((p, size) => listAdminAccounts({ locked_only: true, page: p, page_size: size }))
      const { succeeded, failures } = await runBatch(lockedUsers, (u) => unlockAccount(u.user_id, 'Mở khóa tất cả tài khoản tạm khóa 15p'))
      if (failures.length) setBulkReport({ total: lockedUsers.length, succeeded, failures })
      setNotice(`Đã mở khóa ${succeeded}/${lockedUsers.length} tài khoản đang tạm khóa 15 phút.`)
      setReload((n) => n + 1)
    } catch (error) {
      setBulkPending(false); setFailure(error)
    }
  }

  async function exportAllCsv() {
    setExportingCsv(true)
    try {
      const base = buildAccountQueryParams({ query, accountType, status, lockedOnly, forExport: true })
      const raw = await collectAllPages((p, size) => listAdminAccounts({ ...base, page: p, page_size: size }))
      const all = status === 'FIRST_LOGIN' ? raw.filter((u) => u.must_change_password) : raw
      downloadCsv(
        `komorebi-accounts-${status || 'all'}.csv`,
        ['ID', 'Họ và tên', 'Email', 'Vai trò', 'Trạng thái', 'Tạm khóa 15p', 'Xác minh email', 'Đổi MK lần đầu', 'Khóa tạm đến', 'Hạn xóa 30 ngày', 'Ngày tạo'],
        all.map((u) => [
          u.user_id, u.full_name ?? '', u.email ?? '', u.account_type, u.status,
          isTemporarilyLocked(u) ? 'Có' : 'Không', u.email_verified ? 'Đã xác minh' : 'Chưa xác minh',
          u.must_change_password ? 'Bắt buộc' : 'Không', u.locked_until ?? '',
          u.status === 'PENDING_DELETION' ? getDeletionCountdown(u.deletion_requested_at).label : '', u.created_at ?? '',
        ]),
      )
    } finally {
      setExportingCsv(false)
    }
  }

  return {
    query, accountType, status, lockedOnly, page,
    totalPages: Math.max(1, Math.ceil((listState?.total ?? 0) / (listState?.page_size ?? 10))),
    listState, failure, selectedId, detail, detailLoading, detailError,
    actionDialog, mutationPending, mutationError, notice,
    selectedIds, selectionSummary, bulkDialog, bulkPending, bulkReport, exportingCsv,
    setQuery: updateFilter(setQuery), setAccountType: updateFilter(setAccountType),
    setStatus: updateFilter(setStatus), setLockedOnly: updateFilter(setLockedOnly),
    setPage, setSelectedId, clearFilters, refresh: () => setReload((n) => n + 1),
    openAction: (kind, user) => { setMutationError(''); setActionDialog({ kind, user }) },
    closeAction: () => { setMutationError(''); setActionDialog(null) },
    toggleSelect, toggleSelectAll, clearSelection: () => setSelectedIds(new Set()),
    openBulkAction: (kind) => setBulkDialog({ kind }),
    closeBulkAction: () => setBulkDialog(null),
    dismissBulkReport: () => setBulkReport(null),
    submitAction, submitBulkAction, unlockAllLocked, exportAllCsv,
  }
}
