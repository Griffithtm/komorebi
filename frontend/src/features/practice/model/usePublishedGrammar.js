import { useEffect, useState } from 'react'
import { getPublishedGrammar, listPublishedGrammar } from '../api/publishedGrammarApi.js'
import { resolveStudyLevel } from './studyLevel.js'

export function usePublishedGrammar(currentLevel) {
  const [query] = useState(() => new URLSearchParams(globalThis.location?.search ?? ''))
  const [level, setLevel] = useState(() => resolveStudyLevel(query.get('level'), currentLevel))
  const [status, setStatus] = useState(() => ['DUE', 'MASTERED'].includes(query.get('status')) ? query.get('status') : '')
  const [selection, select] = useState(() => query.get('item') ?? '')
  const [selectedPoint, setSelectedPoint] = useState(null)
  const list = useGrammarRequest(level, listPublishedGrammar, 'level', status, true)
  // A due item may leave the filtered list before a saved review link is opened.
  const detail = useGrammarRequest(selection, getPublishedGrammar, 'id')
  const selected = selection ? list.data?.find((point) => point.id === selection) ?? selectedPoint ?? detail.data : null

  function saveLocation(item, nextLevel = level, nextStatus = status) {
    const url = new URL(globalThis.location.href)
    url.searchParams.set('level', nextLevel)
    if (nextStatus) url.searchParams.set('status', nextStatus)
    else url.searchParams.delete('status')
    if (item) url.searchParams.set('item', item)
    else url.searchParams.delete('item')
    globalThis.history.replaceState(null, '', url)
  }

  useEffect(() => {
    if (!selection) {
      setSelectedPoint(null)
      return
    }
    const point = list.data?.find((item) => item.id === selection)
    if (point) setSelectedPoint(point)
  }, [list.data, selection])

  function changeLevel(event) {
    saveLocation('', event.target.value)
    setSelectedPoint(null)
    select('')
    setLevel(event.target.value)
    list.retry()
  }

  function changeSelection(id) {
    saveLocation(id)
    setSelectedPoint(id ? list.data?.find((point) => point.id === id) ?? null : null)
    select(id)
    detail.retry()
  }

  function changeStatus(event) {
    saveLocation('', level, event.target.value)
    setSelectedPoint(null)
    select('')
    setStatus(event.target.value)
    list.retry()
  }

  return { level, status, list, detail, selected, selection, changeSelection, changeLevel, changeStatus }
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
    const refresh = (event) => { if (event.persisted) setRevision((count) => count + 1) }
    globalThis.addEventListener?.('pageshow', refresh)
    return () => {
      controller.abort()
      globalThis.removeEventListener?.('pageshow', refresh)
    }
  }, [field, key, request, status, value])

  const result = outcome?.key === key ? outcome : null
  return {
    loading: Boolean(key) && !result,
    data: result?.data ?? (keepPrevious && !result?.error && previousData?.value === value && previousData?.status === status ? previousData.data : undefined),
    error: result?.error,
    retry: () => setRevision((count) => count + 1),
  }
}
