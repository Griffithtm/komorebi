import { useEffect, useState } from 'react'
import { readDashboardContext } from '../api/dashboardApi.js'

export function useDashboardContext() {
  const [result, setResult] = useState(null)
  const [revision, setRevision] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    setResult(null)
    readDashboardContext(controller.signal).then((data) => {
      if (!controller.signal.aborted) setResult(data)
    })
    const refresh = (event) => { if (event.persisted) setRevision((value) => value + 1) }
    globalThis.addEventListener?.('pageshow', refresh)
    return () => {
      controller.abort()
      globalThis.removeEventListener?.('pageshow', refresh)
    }
  }, [revision])
  return { result, retry: () => { setResult(null); setRevision((value) => value + 1) } }
}
