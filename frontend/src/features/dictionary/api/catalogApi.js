import { httpClient } from '../../../shared/api/httpClient.js'

const basePath = '/api/v1/dictionary'

export function dictionaryItemsPath(filters) {
  const params = new URLSearchParams()
  for (const [name, value] of Object.entries(filters)) {
    if (value) params.set(name, value)
  }
  return `${basePath}/items?${params}`
}

export function dictionaryTopicsPath(level) {
  return `${basePath}/topics${level ? '?level=' + encodeURIComponent(level) : ''}`
}

export function dictionaryDetailPath(id) {
  return id ? `${basePath}/items/${encodeURIComponent(id)}` : null
}

export function loadDictionary(path, signal) {
  return httpClient(path, { signal })
}

export const dictionaryReportsPath = `${basePath}/reports`
export const dictionaryReviewQueuePath = `${dictionaryReportsPath}/review`

export function dictionaryReviewPath(id) {
  return id ? `${dictionaryReviewQueuePath}/${encodeURIComponent(id)}` : null
}

export function submitDictionaryReport(itemId, description) {
  return httpClient(dictionaryReportsPath, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ item_id: itemId, description }),
  })
}

export function handleDictionaryReport(id, decision) {
  return httpClient(dictionaryReviewPath(id), {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(decision),
  })
}

export function dictionaryMedia(key) {
  const base = import.meta.env.VITE_PUBLIC_MEDIA_BASE_URL
  if (!base || !/^(?:[a-z0-9_-]+\/)*[a-z0-9_.-]+\.(?:svg|mp3)$/i.test(key ?? '')) return null
  try {
    const url = new URL(key, base.replace(/\/$/, '') + '/')
    return ['https:', 'http:'].includes(url.protocol) ? url.href : null
  } catch {
    return null
  }
}

export async function loadDictionaryStrokes(url, signal) {
  const response = await fetch(url, { signal, redirect: 'error', credentials: 'omit' })
  if (!response.ok) throw new Error('Chưa thể tải dữ liệu nét.')
  const svg = new DOMParser().parseFromString(await response.text(), 'image/svg+xml')
  const group = svg.querySelector('g[id^="kvg:StrokePaths_"]')
  const strokes = [...(group?.querySelectorAll('path[d]') ?? [])].map((path) => path.getAttribute('d'))
  if (!strokes.length) throw new Error('Tệp nét chưa có dữ liệu để minh họa thứ tự.')
  const viewBox = svg.documentElement.getAttribute('viewBox') || '0 0 109 109'
  const labels = [...(svg.querySelector('g[id^="kvg:StrokeNumbers_"]')?.querySelectorAll('text') ?? [])]
  const strokeNumbers = labels.map((label, index) => {
    const matrix = /^matrix\(([^)]+)\)$/.exec(label.getAttribute('transform') ?? '')?.[1].trim().split(/[\s,]+/).map(Number)
    return label.textContent.trim() === String(index + 1) && matrix?.length === 6 && matrix.every(Number.isFinite) &&
      matrix.slice(0, 4).join(',') === '1,0,0,1' ? { x: matrix[4], y: matrix[5] } : null
  })
  return { strokes, viewBox, strokeNumbers: strokeNumbers.length === strokes.length && strokeNumbers.every(Boolean) ? strokeNumbers : null }
}
