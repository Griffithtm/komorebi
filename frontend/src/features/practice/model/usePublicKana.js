import { useEffect, useState } from 'react'
import { listPublicKana } from '../api/kanaApi.js'
import { readItemMastery } from '../api/studyApi.js'
import { groupKanaRows } from './kanaGrid.js'

export function usePublicKana(guest) {
  const [script, setScript] = useState('HIRAGANA')
  const [group, setGroup] = useState('BASIC')
  const [selectedId, select] = useState(null)
  const [retry, setRetry] = useState(0)
  const [outcome, setOutcome] = useState(null)
  const [mastery, setMastery] = useState(null)
  const [masteryRevision, setMasteryRevision] = useState(0)
  const key = script + ':' + group + ':' + retry

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller

    listPublicKana({ script, group, signal }).then(
      (items) => { if (!signal.aborted) setOutcome({ key, items }) },
      (error) => { if (!signal.aborted) setOutcome({ key, error: error.message }) },
    )
    return () => controller.abort()
  }, [script, group, key])

  function changeScript(value) {
    if (script === value) return
    setOutcome(null)
    setScript(value)
    select(null)
  }

  function changeGroup(value) {
    if (group === value) return
    setOutcome(null)
    setGroup(value)
    select(null)
  }

  const result = outcome?.key === key ? outcome : null
  const items = result?.items ?? []
  const item = selectedId === null ? items[0] : items.find(({ id }) => id === selectedId)
  const masteryId = !guest && group !== 'COMBO' ? item?.id : null
  const masteryKey = masteryId ? key + ':' + masteryId + ':' + masteryRevision : null

  useEffect(() => {
    setMastery(null)
    if (!masteryKey) return undefined
    const controller = new AbortController()
    const { signal } = controller
    readItemMastery(masteryId, signal).then((value) => {
      if (!signal.aborted) setMastery({ key: masteryKey, data: value })
    }, (error) => {
      if (!signal.aborted) setMastery({ key: masteryKey, error })
    })
    return () => controller.abort()
  }, [masteryId, masteryKey])

  const masteryResult = mastery?.key === masteryKey ? mastery : null

  return {
    script, group, item, select, changeScript, changeGroup,
    rows: groupKanaRows(items),
    loading: !result,
    error: result?.error,
    retry: () => setRetry((count) => count + 1),
    mastery: {
      loading: Boolean(masteryKey) && !masteryResult,
      data: masteryResult?.data,
      error: masteryResult?.error,
      retry: () => setMasteryRevision((count) => count + 1),
    },
  }
}
