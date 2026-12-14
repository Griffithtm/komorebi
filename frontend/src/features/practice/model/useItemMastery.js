import { useEffect, useState } from 'react'
import { readItemMastery } from '../api/studyApi.js'

const ITEM_ID = /^[1-9][0-9]*$/

export function useItemMastery(id, enabled = true) {
  const [revision, setRevision] = useState(0)
  const [outcome, setOutcome] = useState(null)
  const validId = typeof id === 'string' && ITEM_ID.test(id)
  const requestKey = enabled && validId ? id + ':' + revision : null

  useEffect(() => {
    if (!requestKey) return undefined
    const controller = new AbortController()
    const { signal } = controller
    readItemMastery(id, signal).then(
      (data) => { if (!signal.aborted) setOutcome({ key: requestKey, data }) },
      (error) => { if (!signal.aborted) setOutcome({ key: requestKey, error }) },
    )
    return () => controller.abort()
  }, [id, requestKey])

  const result = outcome?.key === requestKey ? outcome : null
  return {
    loading: Boolean(requestKey) && !result,
    data: result?.data,
    error: result?.error,
    retry: () => setRevision((value) => value + 1),
  }
}
