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

  function changeScript(event) {
    if (script !== event.target.value) setOutcome(null)
    setScript(event.target.value)
    select(null)
  }

  function changeGroup(event) {
    if (group !== event.target.value) setOutcome(null)
    setGroup(event.target.value)
    select(null)
  }

  const result = outcome?.key === key ? outcome : null
  const items = result?.items ?? []
  const item = items.find(({ id }) => id === selectedId) ?? items[0]
  const masteryId = !guest && group !== 'COMBO' ? item?.id : null

  useEffect(() => {
    if (!masteryId) return undefined
    const controller = new AbortController()
    const { signal } = controller
    readItemMastery(masteryId, signal).then((value) => {
      if (!signal.aborted) setMastery({ id: masteryId, level: value.mastery_level })
    }, () => {
      if (!signal.aborted) setMastery(null)
    })
    return () => controller.abort()
  }, [masteryId])

  return {
    script, group, item, select, changeScript, changeGroup,
    rows: groupKanaRows(items),
    loading: !result,
    error: result?.error,
    retry: () => setRetry((count) => count + 1),
    mastery: mastery && mastery.id === masteryId ? mastery.level : null,
  }
}
