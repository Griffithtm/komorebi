import { useEffect, useState } from 'react'
import { readLearningSettings } from '../api/learningSettingsApi.js'

const guestSettings = { show_furigana: true, show_han_viet: true, show_stroke_hint: true,
  sound_enabled: true, writing_grid: 'CROSS', current_level: 'INTRO' }

export function useLearningSettings(enabled) {
  const [revision, setRevision] = useState(0)
  const [outcome, setOutcome] = useState(null)
  const key = enabled ? revision : null
  useEffect(() => {
    if (!enabled) {
      setOutcome(null)
      return undefined
    }
    const controller = new AbortController()
    readLearningSettings(controller.signal).then(
      (data) => { if (!controller.signal.aborted) setOutcome({ key, data }) },
      (error) => { if (!controller.signal.aborted) setOutcome({ key, error }) },
    )
    const refresh = (event) => { if (event.persisted) setRevision((value) => value + 1) }
    globalThis.addEventListener?.('pageshow', refresh)
    return () => {
      controller.abort()
      globalThis.removeEventListener?.('pageshow', refresh)
    }
  }, [enabled, key])
  const result = enabled ? outcome?.key === key ? outcome : null : { data: guestSettings }
  return { data: result?.data, error: result?.error, loading: !result,
    retry: () => setRevision((value) => value + 1) }
}
