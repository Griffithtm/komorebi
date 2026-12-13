export const kanaScripts = [
  { value: 'HIRAGANA', label: 'Hiragana' },
  { value: 'KATAKANA', label: 'Katakana' },
]

export const kanaFilters = [
  { value: 'BASIC', label: 'Âm cơ bản' },
  { value: 'VOICED', label: 'Âm có dấu' },
  { value: 'COMBO', label: 'Âm ghép' },
]

export function groupKanaRows(items) {
  const rows = new Map()
  for (const item of items) {
    if (!rows.has(item.rowNo)) rows.set(item.rowNo, Array(5).fill(null))
    rows.get(item.rowNo)[item.colNo - 1] = item
  }
  return Array.from(rows, ([number, cells]) => ({ number, cells }))
}
