export const dictionaryKinds = {
  kanji: 'Kanji',
  word: 'Từ vựng',
  question: 'Câu hỏi',
  exam: 'Đề thi',
  grammar: 'Điểm ngữ pháp',
}

export const initialCatalog = {
  topics: [
    { id: 'nature', name: 'Thiên nhiên', level: 'N5' },
    { id: 'school', name: 'Trường học', level: 'N5' },
    { id: 'transport', name: 'Đi lại', level: 'N4' },
  ],
  entries: [
    { id: 'kanji-hi', kind: 'kanji', text: '日', reading: 'ひ・にち', romaji: 'hi nichi', meaning: 'ngày; mặt trời', han: 'Nhật', level: 'N5', topicId: 'nature', on: 'ニチ・ジツ', kun: 'ひ・か', radical: '日', strokes: 4, example: '日本', exampleReading: 'にほん', wordType: '', audioReading: 'ひ', mastery: 4, verified: true, mnemonic: 'Hình mặt trời trong một khung có đường ngang.' },
    { id: 'kanji-yama', kind: 'kanji', text: '山', reading: 'やま・さん', romaji: 'yama san', meaning: 'núi', han: 'Sơn', level: 'N5', topicId: 'nature', on: 'サン', kun: 'やま', radical: '山', strokes: 3, example: '山', exampleReading: 'やま', wordType: '', audioReading: 'やま', mastery: 2, verified: true, mnemonic: 'Ba nét đứng giống ba đỉnh núi.' },
    { id: 'kanji-kawa', kind: 'kanji', text: '川', reading: 'かわ・せん', romaji: 'kawa sen', meaning: 'sông', han: 'Xuyên', level: 'N5', topicId: 'nature', on: 'セン', kun: 'かわ', radical: '川', strokes: 3, example: '川', exampleReading: 'かわ', wordType: '', audioReading: 'かわ', mastery: 0, verified: true, mnemonic: 'Ba dòng nước chảy song song.' },
    { id: 'word-gakkou', kind: 'word', text: '学校', reading: 'がっこう', romaji: 'gakkou', meaning: 'trường học', han: 'Học hiệu', level: 'N5', topicId: 'school', on: '', kun: '', radical: '', strokes: 0, example: '学校', exampleReading: 'がっこう', sentence: 'へ行きます。', wordType: 'Danh từ', audioReading: 'がっこう', mastery: 3, verified: true, mnemonic: '' },
    { id: 'word-seito', kind: 'word', text: '生徒', reading: 'せいと', romaji: 'seito', meaning: 'học sinh', han: 'Sinh đồ', level: 'N5', topicId: 'school', on: '', kun: '', radical: '', strokes: 0, example: '生徒', exampleReading: 'せいと', sentence: 'が来ます。', wordType: 'Danh từ', audioReading: 'せいと', mastery: 4, verified: false, mnemonic: '' },
    { id: 'word-tokkyuu', kind: 'word', text: '特急', reading: 'とっきゅう', romaji: 'tokkyuu', meaning: 'tàu tốc hành đặc biệt', han: 'Đặc cấp', level: 'N4', topicId: 'transport', on: '', kun: '', radical: '', strokes: 0, example: '特急', exampleReading: 'とっきゅう', sentence: 'に乗ります。', wordType: 'Danh từ', audioReading: 'とっきゅう', mastery: 0, verified: true, mnemonic: '' },
  ],
  history: [],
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
