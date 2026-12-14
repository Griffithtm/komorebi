import { useRef, useState } from 'react'
import { startExamAttempt } from '../api/examAttemptsApi.js'
import { attemptHref } from './liveExam.js'

export function useExamStart(href) {
  const starting = useRef(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  async function start(id, mode) {
    if (starting.current) return
    starting.current = true
    setBusy(true)
    setError(null)
    try {
      const { attempt } = await startExamAttempt({ id, mode })
      window.location.assign(attemptHref(href, attempt.id))
    } catch (failure) {
      setError(failure)
      starting.current = false
      setBusy(false)
    }
  }

  return { start, busy, error, clearError: () => setError(null) }
}
