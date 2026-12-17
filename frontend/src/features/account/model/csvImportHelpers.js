function escapeCell(value) {
  const text = value === null || value === undefined ? '' : String(value)
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}

export function parseCsvLine(line) {
  const result = []
  let current = ''
  let inQuotes = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') { current += '"'; i++ }
      else if (ch === '"') inQuotes = false
      else current += ch
    } else if (ch === '"') {
      inQuotes = true
    } else if (ch === ',') {
      result.push(current)
      current = ''
    } else {
      current += ch
    }
  }
  result.push(current)
  return result
}

export function parseCsvContent(text) {
  const lines = String(text ?? '').replace(/^\uFEFF/, '').split(/\r?\n/)
  const nonEmpty = lines.filter((line) => line.trim() !== '')
  if (nonEmpty.length === 0) throw new Error('Tệp CSV rỗng.')

  const headers = parseCsvLine(nonEmpty[0]).map((h) => h.trim().toLowerCase())
  if (headers.length < 3 || headers[0] !== 'full_name' || headers[1] !== 'email' || headers[2] !== 'temporary_password') {
    throw new Error('Dòng tiêu đề CSV phải là: full_name,email,temporary_password')
  }

  return nonEmpty.slice(1, 101).map((line, index) => {
    const cols = parseCsvLine(line)
    return {
      id: `row-${Date.now()}-${index}`,
      full_name: (cols[0] ?? '').trim(),
      email: (cols[1] ?? '').trim(),
      temporary_password: cols[2] ?? '',
      status: 'UNCHECKED',
      error: cols.length < 3 ? 'Thiếu cột dữ liệu (cần đủ 3 cột).' : '',
    }
  })
}

export function buildCsvTextFromRows(rows) {
  const lines = [
    'full_name,email,temporary_password',
    ...rows.map((r) => [r.full_name, r.email, r.temporary_password].map(escapeCell).join(',')),
  ]
  return '\uFEFF' + lines.join('\r\n') + '\r\n'
}

export function buildCsvFileFromRows(rows, filename = 'content-managers-staging.csv') {
  const csv = buildCsvTextFromRows(rows)
  if (typeof File === 'function') {
    return new File([csv], filename, { type: 'text/csv;charset=utf-8' })
  }
  return new Blob([csv], { type: 'text/csv;charset=utf-8' })
}

// shortcut: gom đợt nhập từ 50 audit_log CREATE_ACCOUNT gần nhất theo phút (không có cột batch_id), nâng cấp nếu cần phân tách 2 lần nhập trong cùng 1 phút
export function groupCsvImportBatches(auditItems = []) {
  const csvLogs = auditItems.filter((item) =>
    item?.action === 'CREATE_ACCOUNT' && String(item?.reason ?? '').toLowerCase().includes('csv'))
  const groups = new Map()
  for (const item of csvLogs) {
    const minute = String(item.created_at ?? '').slice(0, 16)
    const key = `${item.actor_id ?? ''}|${minute}`
    if (!groups.has(key)) {
      groups.set(key, {
        key,
        at: item.created_at,
        actor_name: item.actor_name ?? 'Admin',
        actor_email: item.actor_email ?? '',
        items: [],
      })
    }
    groups.get(key).items.push(item)
  }
  return [...groups.values()]
    .map((g) => ({ ...g, count: g.items.length }))
    .sort((a, b) => String(b.at).localeCompare(String(a.at)))
}
