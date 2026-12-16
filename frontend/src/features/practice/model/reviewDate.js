export function vietnamDay(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)
}

export function reviewDistance(due, today = vietnamDay()) {
  const days = Math.round((Date.parse(due) - Date.parse(today)) / 86400000)
  if (!Number.isFinite(days)) return ''
  return days === 0 ? 'Đến hạn hôm nay' : days < 0 ? `Quá hạn ${-days} ngày` : `Còn ${days} ngày`
}
