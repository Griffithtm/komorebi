import { freshId } from './catalog.js'

export function readCsv(text) {
  const rows = []
  let row = []
  let value = ''
  let quoted = false
  for (let index = 0; index < text.length; index++) {
    const character = text[index]
    if (character === '"') {
      if (quoted && text[index + 1] === '"') {
        value += '"'
        index++
      } else {
        quoted = !quoted
      }
    } else if (character === ',' && !quoted) {
      row.push(value)
      value = ''
    } else if (character === '\n' && !quoted) {
      row.push(value.replace(/\r$/, ''))
      rows.push(row)
      row = []
      value = ''
    } else {
      value += character
    }
  }
  if (quoted) throw new Error('CSV có ô trích dẫn chưa đóng.')
  if (value || row.length) rows.push([...row, value.replace(/\r$/, '')])
  const headers = (rows.shift() ?? []).map((field) => field.trim())
  if (!headers.length) throw new Error('CSV chưa có dòng tiêu đề.')
  return rows.filter((fields) => fields.some((field) => field.trim())).map((fields) =>
    Object.fromEntries(headers.map((field, index) => [field, fields[index]?.trim() ?? ''])),
  )
}

export function inspectImport(text, fileName, topics) {
  const clean = text.replace(/^\uFEFF/, '')
  const isJson = fileName.toLowerCase().endsWith('.json')
  const rows = isJson ? JSON.parse(clean) : readCsv(clean)
  if (!Array.isArray(rows) || rows.length === 0) throw new Error('Tệp chưa có bản ghi.')
  if (rows.length > 250) throw new Error('Bản xem trước nhận tối đa 250 dòng mỗi lần.')
  return rows.map((row, index) => {
    const values = Object.fromEntries(['kind', 'text', 'reading', 'romaji', 'meaning', 'han', 'level', 'topicId'].map(
      (key) => [key, typeof row?.[key] === 'string' ? row[key].trim() : ''],
    ))
    const topic = topics.find((item) => item.id === values.topicId)
    const error = !['kanji', 'word'].includes(values.kind) ? 'Loại phải là kanji hoặc word.' :
      !values.text || !values.meaning || !values.reading ? 'Cần chữ Nhật, cách đọc và nghĩa.' :
      !topic || topic.level !== values.level ? 'Chủ đề phải tồn tại và cùng cấp.' : ''
    return { id: index + 1, line: index + (isJson ? 1 : 2), text: values.text || '—', error, values }
  })
}

export function applyImport(catalog, checks) {
  const entries = [...catalog.entries]
  const history = [...catalog.history]
  for (const { values, error } of checks) {
    if (error) continue
    const index = entries.findIndex((entry) => entry.text === values.text && entry.kind === values.kind && entry.reading === values.reading)
    if (index < 0) {
      const entry = { id: freshId(values.kind), ...values, mastery: 0, verified: false, audioReading: values.reading }
      entries.push(entry)
      history.unshift({ id: freshId('change'), itemId: entry.id, before: '—', after: entry.meaning, action: 'Nhập mới', date: Date.now() })
    } else if (!entries[index].manual && !entries[index].verified) {
      const previous = entries[index]
      entries[index] = { ...previous, ...values, audioReading: values.reading }
      history.unshift({ id: freshId('change'), itemId: previous.id, before: previous.meaning, after: values.meaning, action: 'Cập nhật bằng tệp', date: Date.now() })
    }
  }
  return { ...catalog, entries, history }
}
