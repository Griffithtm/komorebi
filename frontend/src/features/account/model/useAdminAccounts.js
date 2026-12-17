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
  PENDING_DELETION: 'Chờ xóa (30 ngày)',
  DELETED: 'Đã xóa',
}

export const validAdminTabs = ['all', 'locked', 'inactive', 'first-login', 'pending-deletion']

export function isTemporarilyLocked(user) {
  return Boolean(user?.locked_until && Date.parse(user.locked_until) > Date.now())
}

export function getDeletionCountdown(requestedAt, nowMs = Date.now()) {
  if (!requestedAt) return { days: null, label: '—', urgent: false }
  const deadline = Date.parse(requestedAt) + 30 * 86_400_000
  const days = Math.max(0, Math.ceil((deadline - nowMs) / 86_400_000))
  return {
    days,
    label: days === 0 ? 'Đến hạn xóa' : `Còn ${days} ngày`,
    urgent: days <= 3,
  }
}

function readInitialAccountFilters() {
  const qs = new URLSearchParams(globalThis.location?.search ?? '')
  const rawTab = qs.get('tab') ?? ''
  const rawStatus = qs.get('status') ?? ''
  const lockedOnly = qs.get('locked_only') === 'true'
  let tab = validAdminTabs.includes(rawTab) ? rawTab : 'all'
  if (tab === 'all') {
    if (lockedOnly) tab = 'locked'
    else if (rawStatus === 'INACTIVE') tab = 'inactive'
    else if (rawStatus === 'PENDING_DELETION') tab = 'pending-deletion'
  }
  return {
    tab,
    query: qs.get('q') ?? '',
    accountType: qs.get('account_type') ?? '',
    status: tab === 'all' ? rawStatus : '',
    lockedOnly: false,
  }
}

export function useAdminAccounts() {
  const [initial] = useState(readInitialAccountFilters)
  const [tab, setTabState] = useState(initial.tab)
  const [query, setQuery] = useState(initial.query)
  const [accountType, setAccountType] = useState(initial.accountType)
  const [status, setStatus] = useState(initial.status)
  const [lockedOnly, setLockedOnly] = useState(initial.lockedOnly)
  const [page, setPage] = useState(1)
  const [listState, setListState] = useState(null)
  const [tabCounts, setTabCounts] = useState({ locked: 0, inactive: 0, firstLogin: 0, pendingDeletion: 0 })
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
    const params = {
      q: query || undefined,
      account_type: accountType || undefined,
      page: tab === 'first-login' ? 1 : page,
      page_size: tab === 'first-login' ? 50 : 10,
    }
    if (tab === 'locked') params.locked_only = true
    else if (tab === 'inactive') params.status = 'INACTIVE'
    else if (tab === 'first-login') params.status = 'ACTIVE'
    else if (tab === 'pending-deletion') params.status = 'PENDING_DELETION'
    else {
      params.status = status || undefined
      params.locked_only = lockedOnly || undefined
    }

    listAdminAccounts(params, controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return
        if (tab === 'first-login') {
          const items = (data?.items ?? []).filter((u) => u.must_change_password)
          setListState({ items, total: items.length, page: 1, page_size: 50 })
        } else {
          setListState(data)
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted) setFailure(error)
      })
    return () => controller.abort()
  }, [tab, query, accountType, status, lockedOnly, page, reload])

  useEffect(() => {
    const controller = new AbortController()
    // shortcut: đếm must_change_password trên 50 tài khoản ACTIVE đầu vì GET /admin/accounts chưa có tham số lọc riêng
    Promise.all([
      listAdminAccounts({ locked_only: true, page: 1, page_size: 1 }, controller.signal).catch(() => ({ total: 0 })),
      listAdminAccounts({ status: 'INACTIVE', page: 1, page_size: 1 }, controller.signal).catch(() => ({ total: 0 })),
      listAdminAccounts({ status: 'ACTIVE', page: 1, page_size: 50 }, controller.signal).catch(() => ({ items: [] })),
      listAdminAccounts({ status: 'PENDING_DELETION', page: 1, page_size: 1 }, controller.signal).catch(() => ({ total: 0 })),
    ]).then(([lockedRes, inactiveRes, activeRes, pendingRes]) => {
      if (controller.signal.aborted) return
      setTabCounts({
        locked: Number(lockedRes?.total) || 0,
        inactive: Number(inactiveRes?.total) || 0,
        firstLogin: (activeRes?.items ?? []).filter((u) => u.must_change_password).length,
        pendingDeletion: Number(pendingRes?.total) || 0,
      })
    })
    return () => controller.abort()
  }, [reload])

  useEffect(() => {
    setSelectedIds(new Set())
  }, [tab, query, accountType, status, lockedOnly, page, reload])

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

  function changeTab(nextTab) {
    const resolved = validAdminTabs.includes(nextTab) ? nextTab : 'all'
    setTabState(resolved)
    setPage(1)
    setSelectedIds(new Set())
    if (globalThis.location && globalThis.history?.replaceState) {
      const qs = new URLSearchParams(globalThis.location.search)
      qs.delete('locked_only')
      qs.delete('status')
      if (resolved === 'all') qs.delete('tab')
      else qs.set('tab', resolved)
      const search = qs.toString()
      const nextUrl = search ? `${globalThis.location.pathname}?${search}` : globalThis.location.pathname
      globalThis.history.replaceState(null, '', nextUrl)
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

  function toggleSelect(userId) {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(userId)) next.delete(userId)
      else next.add(userId)
      return next
    })
  }

  function toggleSelectAll(items) {
    const ids = items.map((u) => u.user_id)
    setSelectedIds((prev) => {
      const allChecked = ids.length > 0 && ids.every((id) => prev.has(id))
      return allChecked ? new Set() : new Set(ids)
    })
  }

  async function submitBulkAction(event) {
    event.preventDefault()
    if (!bulkDialog || !selectedIds.size) return
    const reason = String(new FormData(event.currentTarget).get('reason') ?? '').trim()
    const byId = new Map((listState?.items ?? []).map((u) => [u.user_id, u]))
    const targets = [...selectedIds].map((id) => byId.get(id)).filter(Boolean)

    setBulkPending(true)
    setBulkReport(null)
    setNotice('')
    let succeeded = 0
    const failures = []

    for (const user of targets) {
      try {
        if (bulkDialog.kind === 'deactivate') await deactivateAccount(user.user_id, reason)
        else if (bulkDialog.kind === 'reactivate') await reactivateAccount(user.user_id, reason)
        else await unlockAccount(user.user_id, reason || 'Mở khóa hàng loạt')
        succeeded++
      } catch (error) {
        failures.push({ label: user.full_name || user.email || `#${user.user_id}`, message: error.message })
      }
    }

    setBulkPending(false)
    setBulkDialog(null)
    setBulkReport({ total: targets.length, succeeded, failures })
    setNotice(`Thao tác hàng loạt hoàn tất: thành công ${succeeded}/${targets.length}.`)
    setReload((n) => n + 1)
  }

  async function unlockAllLocked() {
    setBulkPending(true)
    setBulkReport(null)
    setNotice('')
    try {
      const lockedUsers = await collectAllPages((p, size) => listAdminAccounts({ locked_only: true, page: p, page_size: size }))
      let ok = 0
      const failures = []
      for (const u of lockedUsers) {
        try {
          await unlockAccount(u.user_id, 'Mở khóa tất cả từ tab Tạm khóa 15p')
          ok++
        } catch (err) {
          failures.push({ label: u.full_name || u.email || `#${u.user_id}`, message: err.message })
        }
      }
      if (failures.length) setBulkReport({ total: lockedUsers.length, succeeded: ok, failures })
      setNotice(`Đã mở khóa ${ok}/${lockedUsers.length} tài khoản đang tạm khóa 15 phút.`)
      setReload((n) => n + 1)
    } catch (error) {
      setFailure(error)
    } finally {
      setBulkPending(false)
    }
  }

  async function exportAllCsv() {
    setExportingCsv(true)
    try {
      const base = { q: query || undefined, account_type: accountType || undefined }
      if (tab === 'locked') base.locked_only = true
      else if (tab === 'inactive') base.status = 'INACTIVE'
      else if (tab === 'first-login') base.status = 'ACTIVE'
      else if (tab === 'pending-deletion') base.status = 'PENDING_DELETION'
      else {
        base.status = status || undefined
        base.locked_only = lockedOnly || undefined
      }

      const raw = await collectAllPages((p, size) => listAdminAccounts({ ...base, page: p, page_size: size }))
      const all = tab === 'first-login' ? raw.filter((u) => u.must_change_password) : raw
      downloadCsv(
        `komorebi-accounts-${tab}.csv`,
        ['ID', 'Họ và tên', 'Email', 'Vai trò', 'Trạng thái', 'Tạm khóa 15p', 'Xác minh email', 'Đổi MK lần đầu', 'Khóa tạm đến', 'Hạn xóa 30 ngày', 'Ngày tạo'],
        all.map((u) => [
          u.user_id, u.full_name ?? '', u.email ?? '', u.account_type, u.status,
          isTemporarilyLocked(u) ? 'Có' : 'Không',
          u.email_verified ? 'Đã xác minh' : 'Chưa xác minh',
          u.must_change_password ? 'Bắt buộc' : 'Không',
          u.locked_until ?? '',
          u.status === 'PENDING_DELETION' ? getDeletionCountdown(u.deletion_requested_at).label : '',
          u.created_at ?? '',
        ]),
      )
    } finally {
      setExportingCsv(false)
    }
  }

  const totalPages = Math.max(1, Math.ceil((listState?.total ?? 0) / (listState?.page_size ?? 10)))

  return {
    tab, tabCounts, query, accountType, status, lockedOnly, page, totalPages,
    listState, failure, selectedId, detail, detailLoading, detailError,
    actionDialog, mutationPending, mutationError, notice,
    selectedIds, bulkDialog, bulkPending, bulkReport, exportingCsv,
    setTab: changeTab,
    setQuery: updateFilter(setQuery),
    setAccountType: updateFilter(setAccountType),
    setStatus: updateFilter(setStatus),
    setLockedOnly: updateFilter(setLockedOnly),
    setPage, setSelectedId, clearFilters,
    refresh: () => setReload((n) => n + 1),
    openAction: (kind, user) => { setMutationError(''); setActionDialog({ kind, user }) },
    closeAction: () => { setMutationError(''); setActionDialog(null) },
    toggleSelect, toggleSelectAll, clearSelection: () => setSelectedIds(new Set()),
    openBulkAction: (kind) => setBulkDialog({ kind }),
    closeBulkAction: () => setBulkDialog(null),
    dismissBulkReport: () => setBulkReport(null),
    submitAction, submitBulkAction, unlockAllLocked, exportAllCsv,
  }
}
