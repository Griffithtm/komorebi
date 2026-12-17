function escapeCsvCell(value) {
  const text = value === null || value === undefined ? '' : String(value)
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}

export function downloadCsv(filename, headers, rows) {
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ]
  const blob = new Blob(['\uFEFF' + lines.join('\r\n') + '\r\n'], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

// shortcut: gom tối đa 20 trang (1000 dòng) phía client để xuất CSV theo bộ lọc mà không thêm endpoint mới
export async function collectAllPages(fetchPage, pageSize = 50, maxPages = 20) {
  const first = await fetchPage(1, pageSize)
  const items = [...(first?.items ?? [])]
  const totalPages = Math.min(maxPages, Math.max(1, Math.ceil((first?.total ?? items.length) / pageSize)))
  for (let page = 2; page <= totalPages; page++) {
    const next = await fetchPage(page, pageSize)
    items.push(...(next?.items ?? []))
  }
  return items
}
