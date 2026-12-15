// FR-807: mỗi thẻ mở đúng bước của luồng và giữ bộ lọc ở URL.
export function dashboardCards(data, href) {
  return [
    ...data.levels.flatMap((row) => [
      { label: row.level + ' · Nghĩa chưa kiểm', count: row.unverified_count, href: href('dictionary', 'editor') + '?' + new URLSearchParams({ verified: 'false', level: row.level }) },
      { label: row.level + ' · Chưa có chủ đề', count: row.without_topic_count, href: href('dictionary', 'topics') + '?' + new URLSearchParams({ level: row.level, without_topic: 'true' }) },
    ]),
    ...data.reports.map((row) => ({ label: (row.kind === 'KANJI' ? 'Kanji' : 'Từ vựng') + ' · Báo lỗi chờ xử lý', count: row.open_count,
      href: href('dictionary', 'reports') + '?' + new URLSearchParams({ status: 'OPEN', kind: row.kind }) })),
  ]
}

// BR-20: giữ ID dạng chuỗi và mở trực tiếp mục dù mục không nằm trong trang tìm kiếm đầu.
export function dictionaryEditorHref(href, itemId) {
  return href('dictionary', 'editor') + '?' + new URLSearchParams({ item_id: itemId })
}

// BR-20: URL mục từ không trở thành bộ lọc tìm kiếm, chỉ chọn biểu mẫu biên tập.
export function editorItemFromSearch(search) {
  return new URLSearchParams(search).get('item_id')
}

// BR-20: tìm mới bỏ mục cũ, chọn mục mới giữ nguyên bộ lọc còn lại.
export function editorSelectionUrl(currentUrl, itemId) {
  const url = new URL(currentUrl)
  if (itemId) url.searchParams.set('item_id', itemId)
  else url.searchParams.delete('item_id')
  return url
}
