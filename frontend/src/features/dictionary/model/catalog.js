export const dictionaryKinds = {
  kanji: 'Kanji',
  word: 'Từ vựng',
  question: 'Câu hỏi',
  exam: 'Đề thi',
  grammar: 'Điểm ngữ pháp',
}

export const initialCatalog = {
  resources: [
    { id: 'resource-first', title: 'Luyện tập JLPT', level: 'N5', source: 'JLPT', url: 'https://www.jlpt.jp/' },
  ],
}

export function freshId(prefix) {
  return `${prefix}-${globalThis.crypto.randomUUID()}`
}

export function readCatalog() {
  try {
    return JSON.parse(globalThis.localStorage.getItem('komorebi-dictionary-preview-v1')) ?? initialCatalog
  } catch {
    return initialCatalog
  }
}

export function saveCatalog(catalog) {
  try {
    globalThis.localStorage.setItem('komorebi-dictionary-preview-v1', JSON.stringify(catalog))
  } catch {
    // The preview remains usable in the current screen if storage is unavailable.
  }
}

function normal(value) {
  return String(value ?? '').toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd').trim()
}

export function searchEntries(entries, { query = '', kind = '', level = '' }) {
  const needle = normal(query)
  return entries.filter((entry) => (!kind || entry.kind === kind) && (!level || entry.level === level) &&
    (!needle || [entry.text, entry.reading, entry.romaji, entry.meaning, entry.han].some((value) => normal(value).includes(needle))))
}

export function reportQuery(search = '') {
  const params = new URLSearchParams(search)
  const kind = params.get('kind')
  return {
    kind: Object.hasOwn(dictionaryKinds, kind ?? '') ? kind : 'word',
    target: params.get('target') ?? '',
    label: params.get('label') ?? '',
  }
}

// Đường dẫn nút "Báo lỗi": kind là kanji, word, grammar, question hoặc exam; target là mã nội dung; label là chữ hiển thị.
// Màn gửi báo lỗi chỉ dành cho Learner, nên luôn mở bằng vai trò learner.
export function reportHref(href, kind, target, label) {
  const query = new URLSearchParams({ kind, target, label })
  return `${href('dictionary', 'reports', 'learner')}?${query}`
}

export function safeResourceUrl(value) {
  try {
    const url = new URL(value)
    return ['http:', 'https:'].includes(url.protocol) ? url.href : ''
  } catch {
    return ''
  }
}
