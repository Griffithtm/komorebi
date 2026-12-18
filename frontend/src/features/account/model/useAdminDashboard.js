import { useEffect, useState } from 'react'
import { getAdminDashboard, listAdminAccounts, listAuditLogs } from '../api/adminApi.js'

export function buildAdminDeepLink(href, screen, params = {}) {
  const base = href('account', screen, 'admin')
  const search = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '' && v !== false) search.set(k, String(v))
  }
  const qs = search.toString()
  return qs ? `${base}?${qs}` : base
}

export function useAdminDashboard() {
  const [days, setDays] = useState(7)
  const [data, setData] = useState(null)
  const [lockedCount, setLockedCount] = useState(0)
  const [recentLogs, setRecentLogs] = useState([])
  const [failure, setFailure] = useState(null)
  const [reload, setReload] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    setFailure(null)
    Promise.all([
      getAdminDashboard(days, controller.signal),
      listAdminAccounts({ locked_only: true, page: 1, page_size: 1 }, controller.signal).catch(() => ({ total: 0 })),
      listAuditLogs({ page: 1, page_size: 5 }, controller.signal).catch(() => ({ items: [] })),
    ]).then(
      ([dash, lockedRes, logsRes]) => {
        if (controller.signal.aborted) return
        setData(dash)
        setLockedCount(Number(lockedRes?.total) || 0)
        setRecentLogs(logsRes?.items ?? [])
      },
      (error) => {
        if (!controller.signal.aborted) setFailure(error)
      },
    )
    return () => controller.abort()
  }, [days, reload])

  return {
    days, data, lockedCount, recentLogs, failure, setDays,
    refresh: () => {
      setData(null)
      setFailure(null)
      setReload((n) => n + 1)
    },
  }
}
