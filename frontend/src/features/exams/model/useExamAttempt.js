import { useEffect, useRef, useState } from 'react'
import { abandonExamAttempt, getExamAttempt, saveExamAnswer, submitExamSection } from '../api/examAttemptsApi.js'

export function useExamAttempt(id) {
  const [outcome, setOutcome] = useState(null)
  const [revision, setRevision] = useState(0)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const changing = useRef(false)
  const state = outcome?.state
  const timer = useServerTimer(state)

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    getExamAttempt({ id, signal }).then(
      (data) => { if (!signal.aborted) setOutcome({ state: data }) },
      (error) => { if (!signal.aborted) setOutcome({ error }) },
    )
    return () => controller.abort()
  }, [id, revision])

  useEffect(() => {
    if (timer === 0 && state?.deadline_at && !busy) {
      const retry = window.setTimeout(() => setRevision((count) => count + 1), 500)
      return () => window.clearTimeout(retry)
    }
    return undefined
  }, [timer, state, busy])

  async function change(changeAttempt) {
    if (changing.current) return
    changing.current = true
    setBusy(true)
    setMessage('')
    try {
      setOutcome({ state: await changeAttempt() })
    } catch (error) {
      setMessage(error.message)
      if ([401, 403, 409].includes(error.status)) setRevision((count) => count + 1)
    } finally {
      setBusy(false)
      changing.current = false
    }
  }

  return {
    state, error: outcome?.error, busy, timer, message,
    retry: () => setRevision((count) => count + 1),
    save: (questionId, option) => change(() => saveExamAnswer({ id, questionId, option })),
    submit: () => change(() => submitExamSection({ id, section: state.active_section })),
    abandon: () => change(() => abandonExamAttempt({ id })),
  }
}

function useServerTimer(state) {
  const [seconds, setSeconds] = useState(null)

  useEffect(() => {
    if (!state?.deadline_at) return undefined
    const start = performance.now()
    const millis = Date.parse(state.deadline_at) - Date.parse(state.server_now)
    const tick = () => setSeconds({ state, value: Math.max(0, Math.ceil((millis - (performance.now() - start)) / 1000)) })
    tick()
    const interval = window.setInterval(tick, 250)
    return () => window.clearInterval(interval)
  }, [state])

  return seconds?.state === state ? seconds?.value ?? null : null
}
