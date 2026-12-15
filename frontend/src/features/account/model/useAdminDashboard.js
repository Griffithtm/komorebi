import { useEffect, useState } from 'react'
import { getAdminDashboard } from '../api/adminApi.js'

export function useAdminDashboard() {
  const [days, setDays] = useState(7)
  const [data, setData] = useState(null)
  const [failure, setFailure] = useState(null)
  const [reload, setReload] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    setFailure(null)
    getAdminDashboard(days, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setData(result)
      })
      .catch((error) => {
        if (!controller.signal.aborted) setFailure(error)
      })
    return () => controller.abort()
  }, [days, reload])

  return {
    days, data, failure, setDays,
    refresh: () => {
      setData(null)
      setFailure(null)
      setReload((n) => n + 1)
    },
  }
}
