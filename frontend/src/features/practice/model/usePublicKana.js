import { useEffect, useState } from 'react'
import { listPublicKana } from '../api/kanaApi.js'
import { groupKanaRows } from './kanaGrid.js'
import { useItemMastery } from './useItemMastery.js'

export function usePublicKana(guest) {
  const [script, setScript] = useState('HIRAGANA')
  const [group, setGroup] = useState('BASIC')
  const [selectedId, select] = useState(null)
  const [catalogRevision, setCatalogRevision] = useState(0)
  const [outcome, setOutcome] = useState(null)
  const catalogKey = script + ':' + group + ':' + catalogRevision

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller

    listPublicKana({ script, group, signal }).then(
      (items) => { if (!signal.aborted) setOutcome({ key: catalogKey, items }) },
      (error) => { if (!signal.aborted) setOutcome({ key: catalogKey, error }) },
    )
    return () => controller.abort()
  }, [script, group, catalogRevision, catalogKey])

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

  const result = outcome?.key === catalogKey ? outcome : null
  const items = result?.items ?? []
  const item = selectedId === null ? items[0] : items.find(({ id }) => id === selectedId)
  const mastery = useItemMastery(item?.id, !guest && group !== 'COMBO')

  return {
    script, group, item, select, changeScript, changeGroup,
    rows: groupKanaRows(items),
    loading: !result,
    error: result?.error,
    retry: () => setCatalogRevision((count) => count + 1),
    mastery,
  }
}
