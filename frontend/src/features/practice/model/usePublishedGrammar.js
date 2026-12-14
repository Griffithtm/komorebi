import { useEffect, useState } from 'react'
import { getPublishedGrammar, listPublishedGrammar } from '../api/publishedGrammarApi.js'

export function usePublishedGrammar() {
  const [query] = useState(() => new URLSearchParams(globalThis.location?.search ?? ''))
  const [level, setLevel] = useState(() => query.get('level') === 'N4' ? 'N4' : 'N5')
  const [status, setStatus] = useState(() => query.get('status') === 'DUE' ? 'DUE' : '')
  const [selection, select] = useState(() => query.get('item') ?? '')
  const [selectedPoint, setSelectedPoint] = useState(null)
  const list = useGrammarRequest(level, listPublishedGrammar, 'level', status, true)
  const selected = selection ? list.data?.find((point) => point.id === selection) ?? selectedPoint : null
  const detail = useGrammarRequest(selected?.id, getPublishedGrammar, 'id')

  useEffect(() => {
    if (!selection) {
      setSelectedPoint(null)
      return
    }
    const point = list.data?.find((item) => item.id === selection)
    if (point) setSelectedPoint(point)
  }, [list.data, selection])

  function changeLevel(event) {
    setSelectedPoint(null)
    select('')
    setLevel(event.target.value)
    list.retry()
  }

  function changeSelection(id) {
    setSelectedPoint(id ? list.data?.find((point) => point.id === id) ?? null : null)
    select(id)
    detail.retry()
  }

  function changeStatus(event) {
    setSelectedPoint(null)
    select('')
    setStatus(event.target.value)
    list.retry()
  }

  return { level, status, list, detail, selected, changeSelection, changeLevel, changeStatus }
}

function useGrammarRequest(value, request, field, status = '', keepPrevious = false) {
  const [revision, setRevision] = useState(0)
  const [outcome, setOutcome] = useState(null)
  const [previousData, setPreviousData] = useState(undefined)
  const key = value ? value + ':' + status + ':' + revision : null

  useEffect(() => {
    if (!key) return undefined
    const controller = new AbortController()
    const { signal } = controller
    request({ [field]: value, status, signal }).then(
      (data) => {
        if (!signal.aborted) {
          setPreviousData({ value, status, data })
          setOutcome({ key, data })
        }
      },
      (error) => { if (!signal.aborted) setOutcome({ key, error }) },
    )
    return () => controller.abort()
  }, [field, key, request, status, value])

  const result = outcome?.key === key ? outcome : null
  return {
    loading: Boolean(key) && !result,
    data: result?.data ?? (keepPrevious && !result?.error && previousData?.value === value && previousData?.status === status ? previousData.data : undefined),
    error: result?.error,
    retry: () => setRevision((count) => count + 1),
  }
}
