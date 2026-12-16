import { useEffect, useState } from 'react'
import { dictionaryItemsPath, dictionaryDetailPath, loadDictionary } from '../../dictionary/index.js'
import { resolveStudyLevel } from './studyLevel.js'

export function usePronunciation(currentLevel) {
  const [filters, setFilters] = useState(() => ({
    level: resolveStudyLevel(new URLSearchParams(globalThis.location?.search ?? '').get('level'), currentLevel),
    q: '', offset: 0,
  }))
  const [selected, setSelected] = useState('')
  const [revision, setRevision] = useState(0)
  const [outcome, setOutcome] = useState(null)
  const [detail, setDetail] = useState(null)
  const key = JSON.stringify(filters) + ':' + revision
  useEffect(() => {
    const controller = new AbortController()
    loadDictionary(dictionaryItemsPath({ ...filters, kind: 'WORD', limit: 12 }), controller.signal).then(
      (data) => {
        if (!Array.isArray(data?.items) || typeof data.has_more !== 'boolean' || data.items.some((item) =>
          typeof item.id !== 'string' || item.kind !== 'WORD' || typeof item.text !== 'string' ||
          !(item.reading === null || typeof item.reading === 'string') ||
          !(item.meaning_vi === null || typeof item.meaning_vi === 'string')))
          throw new Error('Dữ liệu phát âm không hợp lệ.')
        if (!controller.signal.aborted) setOutcome({ key, data })
      },
    ).catch((error) => { if (!controller.signal.aborted) setOutcome({ key, error }) })
    return () => controller.abort()
  }, [key])
  useEffect(() => {
    if (!selected) return undefined
    const controller = new AbortController()
    loadDictionary(dictionaryDetailPath(selected), controller.signal).then(
      (data) => {
        if (data?.item?.id !== selected || data.item.kind !== 'WORD' || typeof data.item.text !== 'string' ||
          !(data.item.reading === null || typeof data.item.reading === 'string') ||
          !(data.audio_key === null || typeof data.audio_key === 'string')) throw new Error('Chi tiết phát âm không hợp lệ.')
        if (!controller.signal.aborted) setDetail({ selected, revision, data })
      },
    ).catch((error) => { if (!controller.signal.aborted) setDetail({ selected, revision, error }) })
    return () => controller.abort()
  }, [selected, revision])
  function search(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setSelected('')
    setFilters({ level: form.get('level'), q: String(form.get('q') ?? '').trim(), offset: 0 })
    setRevision((value) => value + 1)
  }
  return { filters, selected, select: setSelected, search,
    page: (direction) => { setSelected(''); setFilters((value) => ({ ...value, offset: Math.max(0, value.offset + direction * 12) })) },
    result: outcome?.key === key ? outcome : null,
    detail: detail?.selected === selected && detail.revision === revision ? detail : null,
    retry: () => setRevision((value) => value + 1) }
}
