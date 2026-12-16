import { httpClient } from '../../../shared/api/httpClient.js'

const basePath = '/api/v1/dictionary'

export function dictionaryItemsPath(filters) {
  const params = new URLSearchParams()
  for (const [name, value] of Object.entries(filters)) {
    if (value !== undefined && value !== null && value !== '') params.set(name, value)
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

// BR-18: chỉ tải khi người học đã đăng nhập để không gửi yêu cầu Guest.
export const dictionaryProgressPath = basePath + '/progress'

export const dictionaryReportsPath = `${basePath}/reports`
// BR-21: bỏ status để xem mọi trạng thái của chính người gửi.
export function myDictionaryReportsPath(status = '') {
  return dictionaryReportsPath + (status ? '?status=' + encodeURIComponent(status) : '')
}

// BR-21: backend kiểm cùng luật mô tả với tạo mới và kiểm chủ sở hữu.
export function editMyDictionaryReport(id, description) {
  return httpClient(dictionaryReportsPath + '/' + encodeURIComponent(id), {
    method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ description }),
  })
}

// BR-21: chỉ rút OPEN, không gửi chủ sở hữu từ trình duyệt.
export function withdrawMyDictionaryReport(id) {
  return httpClient(dictionaryReportsPath + '/' + encodeURIComponent(id), { method: 'DELETE' })
}

export const dictionaryReviewQueuePath = `${dictionaryReportsPath}/review`

// BR-21: bộ lọc hàng chờ vẫn chịu phạm vi vai trò tại backend.
export function dictionaryReviewListPath(filters = {}) {
  const params = new URLSearchParams(Object.entries(filters).filter(([, value]) => value !== '' && value !== undefined && value !== null))
  return dictionaryReviewQueuePath + (params.size ? '?' + params : '')
}

export function dictionaryReviewPath(id) {
  return id ? `${dictionaryReviewQueuePath}/${encodeURIComponent(id)}` : null
}

// Không đặt Content-Type: trình duyệt tự ghi multipart/form-data kèm boundary.
export function importDictionaryFile(file) {
  const body = new FormData()
  body.append('file', file)
  return httpClient(`${basePath}/manage/imports`, { method: 'POST', body })
}

// BR-19: backend kiểm cùng luật nhập thật nhưng rollback toàn bộ giao dịch.
export function dryRunDictionaryFile(file) {
  const body = new FormData()
  body.append('file', file)
  return httpClient(`${basePath}/manage/imports?dry_run=true`, { method: 'POST', body })
}

// FR-807: ba khối đọc độc lập để lỗi một danh sách không che số liệu còn lại.
export const dictionaryDashboardPath = basePath + '/manage/dashboard'
export const dictionaryMyChangesPath = basePath + '/manage/changes/mine'
export const dictionaryTakenDownPath = basePath + '/manage/taken-down'

export const dictionaryImportHistoryPath = `${basePath}/manage/imports`

// BR-19: giữ nguyên độ chính xác thời điểm khi mở chi tiết lần nhập.
export function dictionaryImportChangesPath(importedAt) {
  return importedAt ? `${basePath}/manage/imports/changes?at=${encodeURIComponent(importedAt)}` : null
}

// BR-19: tải CSV bằng phiên đăng nhập hiện có của trình duyệt.
export function dictionaryExportPath(level, topicId) {
  const params = new URLSearchParams({ level })
  if (topicId) params.set('topic_id', topicId)
  return basePath + '/manage/exports?' + params
}

export function dictionaryChangesPath(id, filters = {}) {
  if (!id) return null
  const params = new URLSearchParams(Object.entries(filters).filter(([, value]) => value))
  return basePath + '/manage/items/' + encodeURIComponent(id) + '/changes' + (params.size ? '?' + params : '')
}

// BR-20: backend so sánh dưới khóa trước khi khôi phục, giao diện không tự ghi giá trị cũ.
export function revertDictionaryChange(id, changeId) {
  return sendManage('/items/' + encodeURIComponent(id) + '/changes/' + encodeURIComponent(changeId) + '/revert', 'POST')
}

function sendManage(path, method, body) {
  return httpClient(`${basePath}/manage${path}`, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
}

// BR-19, BR-20: tạo bằng tay dùng cùng cột như tệp nhập, backend ghi lịch sử MANUAL.
export function createDictionaryItem(item) {
  return sendManage('/items', 'POST', item)
}

// BR-20: backend chỉ xác nhận mục chưa kiểm và trả số mục thật sự đổi.
export function verifyDictionaryItems(itemIds) {
  return sendManage('/items/verify', 'POST', { item_ids: itemIds })
}

// Trả về mục sau khi sửa, cùng dạng GET /items/{id}.
export function updateDictionaryItem(id, changes) {
  return sendManage(`/items/${encodeURIComponent(id)}`, 'PATCH', changes)
}

export function createTopic(name, level) {
  return sendManage('/topics', 'POST', { name, level })
}

export function renameTopic(id, name) {
  return sendManage(`/topics/${encodeURIComponent(id)}`, 'PATCH', { name })
}

// topic_ids phải đủ mọi chủ đề của cấp, theo thứ tự mới.
export function reorderTopics(level, topicIds) {
  return sendManage('/topics/order', 'PUT', { level, topic_ids: topicIds })
}

// BR-19, BR-20: một lần tải thống kê cho toàn bộ chủ đề của cấp.
export function dictionaryTopicStatsPath(level) {
  return basePath + '/manage/topics/stats?level=' + encodeURIComponent(level)
}

// BR-19: backend chỉ xóa chủ đề rỗng và đánh lại thứ tự.
export function deleteTopic(id) {
  return sendManage('/topics/' + encodeURIComponent(id), 'DELETE')
}

// BR-20: gỡ mục qua backend để ghi lịch sử TOPIC.
export function removeTopicItem(topicId, itemId) {
  return sendManage('/topics/' + encodeURIComponent(topicId) + '/items/' + encodeURIComponent(itemId), 'DELETE')
}

export function assignToTopic(id, itemIds) {
  return sendManage(`/topics/${encodeURIComponent(id)}/items`, 'POST', { item_ids: itemIds })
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
  const labels = [...(svg.querySelector('g[id^="kvg:StrokeNumbers_"]')?.querySelectorAll('text') ?? [])]
  const strokeNumbers = labels.map((label, index) => {
    const matrix = /^matrix\(([^)]+)\)$/.exec(label.getAttribute('transform') ?? '')?.[1].trim().split(/[\s,]+/).map(Number)
    return label.textContent.trim() === String(index + 1) && matrix?.length === 6 && matrix.every(Number.isFinite) &&
      matrix.slice(0, 4).join(',') === '1,0,0,1' ? { x: matrix[4], y: matrix[5] } : null
  })
  return { strokes, viewBox, strokeNumbers: strokeNumbers.length === strokes.length && strokeNumbers.every(Boolean) ? strokeNumbers : null }
}
