import { useEffect, useState } from 'react'
import { loadDictionary } from '../api/catalogApi.js'

export function useCatalogRequest(path, load = loadDictionary) {
  const [request, setRequest] = useState({})
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!path) return
    const controller = new AbortController()
    load(path, controller.signal).then(
      (data) => { if (!controller.signal.aborted) setRequest({ path, attempt, state: 'ready', data }) },
      (error) => { if (!controller.signal.aborted) setRequest({ path, attempt, state: 'error', error }) },
    )
    return () => controller.abort()
  }, [path, load, attempt])

  if (!path) return { state: 'idle' }
  if (request.path !== path || request.attempt !== attempt) return { state: 'loading' }
  return { ...request, retry: () => setAttempt(attempt + 1) }
}
