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

// Không đặt Content-Type: trình duyệt tự ghi multipart/form-data kèm boundary.
export function importDictionaryFile(file) {
  const body = new FormData()
  body.append('file', file)
  return httpClient(`${basePath}/manage/imports`, { method: 'POST', body })
}

export function dictionaryChangesPath(id) {
  return id ? `${basePath}/manage/items/${encodeURIComponent(id)}/changes` : null
}

// Trả về mục sau khi sửa, cùng dạng GET /items/{id}.
export function updateDictionaryItem(id, changes) {
  return httpClient(`${basePath}/manage/items/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(changes),
  })
}

// Câu hỏi gửi question_id, đề gửi exam_id; kanji, từ và điểm ngữ pháp cùng bảng mục học nên gửi item_id.
const reportTargetFields = { question: 'question_id', exam: 'exam_id' }

export function submitDictionaryReport(kind, target, description) {
  return httpClient(dictionaryReportsPath, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ [reportTargetFields[kind] ?? 'item_id']: target, description }),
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
  return { strokes, viewBox }
}
