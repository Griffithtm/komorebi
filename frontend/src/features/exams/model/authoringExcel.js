const encoder = new TextEncoder()
const decoder = new TextDecoder()
const maxBytes = 10 * 1024 * 1024

// Read only the worksheet XML needed by the authoring templates.
export async function readWorkbook(file) {
  if (!file.name.toLowerCase().endsWith('.xlsx') || file.size > maxBytes) throw new Error('Chọn tệp .xlsx tối đa 10 MB.')
  const bytes = new Uint8Array(await file.arrayBuffer())
  const view = new DataView(bytes.buffer)
  let end = bytes.length - 22
  for (; end >= Math.max(0, bytes.length - 65557); end--) {
    if (view.getUint32(end, true) === 0x06054b50 && end + 22 + view.getUint16(end + 20, true) === bytes.length) break
  }
  if (end < 0 || view.getUint32(end, true) !== 0x06054b50) throw new Error('Tệp Excel không hợp lệ.')
  const count = view.getUint16(end + 10, true)
  let offset = view.getUint32(end + 16, true)
  let total = 0
  const entries = new Map()
  if (count > 500 || view.getUint16(end + 4, true)) throw new Error('Tệp Excel vượt giới hạn.')
  for (let i = 0; i < count; i++) {
    if (offset + 46 > end || view.getUint32(offset, true) !== 0x02014b50) throw new Error('Tệp Excel bị hỏng.')
    const flags = view.getUint16(offset + 8, true), method = view.getUint16(offset + 10, true)
    const compressed = view.getUint32(offset + 20, true), size = view.getUint32(offset + 24, true)
    const nameLength = view.getUint16(offset + 28, true), extra = view.getUint16(offset + 30, true)
    const comment = view.getUint16(offset + 32, true), local = view.getUint32(offset + 42, true)
    const name = decoder.decode(bytes.subarray(offset + 46, offset + 46 + nameLength))
    total += size
    if ((flags & 1) || ![0, 8].includes(method) || total > maxBytes || local + 30 > bytes.length
      || view.getUint32(local, true) !== 0x04034b50) throw new Error('Tệp Excel mã hóa, hỏng hoặc vượt giới hạn 10 MB.')
    const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true)
    if (start + compressed > bytes.length) throw new Error('Tệp Excel bị hỏng.')
    entries.set(name, async () => {
      const data = bytes.slice(start, start + compressed)
      if (method === 0) {
        if (data.length !== size) throw new Error('Tệp Excel bị hỏng.')
        return decoder.decode(data)
      }
      const reader = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader()
      const chunks = []
      let length = 0
      try {
        while (true) {
          const part = await reader.read()
          if (part.done) break
          length += part.value.length
          if (length > size) throw new Error('Tệp Excel vượt giới hạn giải nén.')
          chunks.push(part.value)
        }
      } finally { await reader.cancel().catch(() => {}) }
      if (length !== size) throw new Error('Tệp Excel bị hỏng.')
      const result = new Uint8Array(length)
      let position = 0
      for (const chunk of chunks) { result.set(chunk, position); position += chunk.length }
      return decoder.decode(result)
    })
    offset += 46 + nameLength + extra + comment
  }
  const xml = async (path) => {
    if (!entries.has(path)) throw new Error('Thiếu thành phần Excel: ' + path)
    const doc = new DOMParser().parseFromString(await entries.get(path)(), 'application/xml')
    if (doc.querySelector('parsererror')) throw new Error('XML trong Excel không hợp lệ.')
    return doc
  }
  const workbook = await xml('xl/workbook.xml')
  const relations = await xml('xl/_rels/workbook.xml.rels')
  const targets = new Map([...relations.getElementsByTagName('Relationship')]
    .filter((r) => r.getAttribute('TargetMode') !== 'External')
    .map((r) => [r.getAttribute('Id'), r.getAttribute('Target')]))
  const shared = entries.has('xl/sharedStrings.xml')
    ? [...(await xml('xl/sharedStrings.xml')).getElementsByTagName('si')].map((si) => si.textContent) : []
  const sheets = {}
  for (const sheet of workbook.getElementsByTagName('sheet')) {
    const target = targets.get(sheet.getAttribute('r:id'))
    if (!target || target.includes('..')) throw new Error('Đường dẫn sheet không hợp lệ.')
    const path = target.startsWith('/') ? target.slice(1) : 'xl/' + target
    const doc = await xml(path)
    const rows = []
    for (const row of doc.getElementsByTagName('row')) {
      if (rows.length >= 1000) throw new Error('Mỗi sheet tối đa 1000 dòng.')
      const cells = {}
      for (const cell of row.getElementsByTagName('c')) {
        if (cell.getElementsByTagName('f').length) throw new Error('Không hỗ trợ công thức Excel.')
        const column = cell.getAttribute('r')?.match(/^[A-Z]+/)?.[0]
        if (!column) throw new Error('Ô Excel thiếu địa chỉ.')
        const raw = cell.getElementsByTagName('v')[0]?.textContent ?? ''
        const type = cell.getAttribute('t')
        cells[column] = (type === 's' ? shared[Number(raw)] ?? '' : type === 'inlineStr' ? cell.textContent : raw).trim()
      }
      if (Object.values(cells).some(Boolean)) rows.push(cells)
    }
    const headers = rows.shift() ?? {}
    sheets[sheet.getAttribute('name')] = rows.map((row) => Object.fromEntries(
      Object.entries(headers).filter(([, header]) => header).map(([column, header]) => [header, row[column] ?? ''])))
  }
  return sheets
}

const grammarHeaders = {
  Grammar: ['point_code', 'title', 'level', 'lesson_no', 'structure', 'explanation', 'source', 'source_note'],
  Examples: ['sentence_ja', 'meaning_vi', 'source', 'source_ref'],
  Exercises: ['type', 'prompt', 'explanation', 'option_1', 'option_2', 'option_3', 'option_4', 'correct_option'],
}
const bankHeaders = {
  Groups: ['level', 'section', 'passage', 'audio_key', 'image_key', 'source', 'source_note'],
  Questions: ['level', 'section', 'type', 'prompt', 'group_id', 'sort_order', 'audio_key', 'image_key', 'explanation',
    'source', 'source_note', 'option_1', 'option_2', 'option_3', 'option_4', 'correct_option'],
}
const examplesForTemplate = {
  Grammar: [['N5-001', 'Mẫu はです', 'N5', '1', 'A は B です', 'Giới thiệu A là B', 'AI_ASSISTED']],
  Examples: [['わたしは学生です。', 'Tôi là học sinh.', 'AI_ASSISTED']],
  Exercises: [
    ['SINGLE_CHOICE', 'わたし（　）学生です。', 'Dùng trợ từ は', 'は', 'を', 'に', 'で', '1'],
    ['STAR_ORDER', 'わたし（　）学生です。', '', 'は', 'を', 'に', 'で', '1'],
  ],
  Groups: [['N5', 'GRAMMAR_READING', 'わたしは学生です。', '', '', 'AI_ASSISTED']],
  Questions: [['N5', 'VOCABULARY', 'SINGLE_CHOICE', '「本」はどれですか。', '', '', '', '', '本 là sách', 'AI_ASSISTED', '', '本', '水', '山', '人', '1']],
}
const sources = ['SELF', 'AI_ASSISTED', 'REFERENCE']
const sections = ['VOCABULARY', 'GRAMMAR_READING', 'LISTENING']
const types = ['SINGLE_CHOICE', 'STAR_ORDER']
function requireValue(condition, message) { if (!condition) throw new Error(message) }
function options(row) {
  const correct = Number(row.correct_option)
  requireValue([1, 2, 3, 4].includes(correct), 'Đáp án đúng phải từ 1 đến 4.')
  return Array.from({ length: 4 }, (_, i) => {
    const content = row['option_' + (i + 1)] ?? ''
    requireValue(content && content.length <= 500, 'Cần đủ bốn lựa chọn, mỗi lựa chọn tối đa 500 ký tự.')
    return { content, is_correct: correct === i + 1 }
  })
}
function source(row) {
  requireValue(sources.includes(row.source) && (row.source !== 'REFERENCE' || row.source_note), 'Nguồn không hợp lệ hoặc thiếu ghi chú nguồn.')
}
export function grammarFromWorkbook(sheets) {
  requireValue(sheets.Grammar?.length === 1 && sheets.Examples && sheets.Exercises, 'Cần một dòng Grammar và hai sheet Examples, Exercises.')
  const row = sheets.Grammar[0]
  source(row)
  requireValue(row.point_code && row.point_code.length <= 20 && row.title && row.title.length <= 100
    && ['N5', 'N4'].includes(row.level) && Number.isInteger(Number(row.lesson_no)) && Number(row.lesson_no) > 0
    && Number(row.lesson_no) <= 32767 && row.structure && row.structure.length <= 300 && row.explanation, 'Thông tin Grammar chưa hợp lệ.')
  const examples = sheets.Examples.map((item) => {
    requireValue(item.sentence_ja && item.sentence_ja.length <= 500 && (item.meaning_vi ?? '').length <= 500
      && ['SELF', 'AI_ASSISTED', 'TATOEBA'].includes(item.source) && (item.source !== 'TATOEBA' || item.source_ref), 'Ví dụ chưa hợp lệ.')
    return { ...item, meaning_vi: item.meaning_vi ?? '', source_ref: item.source_ref ?? '' }
  })
  const exercises = sheets.Exercises.map((item) => {
    requireValue(types.includes(item.type) && item.prompt, 'Bài tập thiếu dạng hoặc yêu cầu.')
    return { type: item.type, prompt: item.prompt, explanation: item.explanation ?? '', options: options(item) }
  })
  return { ...row, examples, exercises }
}
export function bankFromWorkbook(sheets) {
  const groups = (sheets.Groups ?? []).map((row, i) => {
    source(row)
    requireValue(['N5', 'N4'].includes(row.level) && sections.includes(row.section)
      && (row.passage || row.audio_key || row.image_key), 'Groups dòng ' + (i + 2) + ' chưa hợp lệ.')
    return { ...row, kind: 'group', label: 'Nhóm dòng ' + (i + 2) }
  })
  const questions = (sheets.Questions ?? []).map((row, i) => {
    source(row)
    requireValue(['N5', 'N4'].includes(row.level) && sections.includes(row.section) && types.includes(row.type)
      && row.prompt && (row.section !== 'LISTENING' || row.audio_key || row.group_id)
      && (!row.group_id || /^\d+$/.test(row.group_id) && Number.isInteger(Number(row.sort_order)) && Number(row.sort_order) > 0),
    'Questions dòng ' + (i + 2) + ' chưa hợp lệ.')
    return { ...row, options: options(row), kind: 'question', label: 'Câu dòng ' + (i + 2) + ' · ' + row.prompt }
  })
  requireValue(groups.length + questions.length > 0, 'Excel chưa có dữ liệu câu hỏi hoặc nhóm.')
  return [...groups, ...questions]
}

// Store-only ZIP is sufficient for the small downloadable templates.
function zip(files) {
  const chunks = [], directory = []
  let offset = 0
  const crc32 = (data) => {
    let crc = -1
    for (const byte of data) { crc ^= byte; for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1)) }
    return (crc ^ -1) >>> 0
  }
  const header = (size) => { const bytes = new Uint8Array(size); return [bytes, new DataView(bytes.buffer)] }
  for (const [name, content] of Object.entries(files)) {
    const path = encoder.encode(name), data = encoder.encode(content), crc = crc32(data)
    const [local, l] = header(30)
    l.setUint32(0, 0x04034b50, true); l.setUint16(4, 20, true); l.setUint32(14, crc, true)
    l.setUint32(18, data.length, true); l.setUint32(22, data.length, true); l.setUint16(26, path.length, true)
    const [central, c] = header(46)
    c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true)
    c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, data.length, true)
    c.setUint16(28, path.length, true); c.setUint32(42, offset, true)
    chunks.push(local, path, data); directory.push(central, path)
    offset += local.length + path.length + data.length
  }
  const [end, e] = header(22)
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, Object.keys(files).length, true); e.setUint16(10, Object.keys(files).length, true)
  e.setUint32(12, directory.reduce((n, part) => n + part.length, 0), true); e.setUint32(16, offset, true)
  return new Blob([...chunks, ...directory, end], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
}
export function templateWorkbook(kind) {
  const headers = kind === 'grammar' ? grammarHeaders : bankHeaders
  const names = Object.keys(headers)
  const ns = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'
  const rel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
  const pkg = 'http://schemas.openxmlformats.org/package/2006/relationships'
  const files = {
    '[Content_Types].xml': '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
      + names.map((_, i) => '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('') + '</Types>',
    '_rels/.rels': '<Relationships xmlns="' + pkg + '"><Relationship Id="rId1" Type="' + rel + '/officeDocument" Target="xl/workbook.xml"/></Relationships>',
    'xl/workbook.xml': '<workbook xmlns="' + ns + '" xmlns:r="' + rel + '"><sheets>'
      + names.map((name, i) => '<sheet name="' + name + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>').join('') + '</sheets></workbook>',
    'xl/_rels/workbook.xml.rels': '<Relationships xmlns="' + pkg + '">'
      + names.map((_, i) => '<Relationship Id="rId' + (i + 1) + '" Type="' + rel + '/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>').join('') + '</Relationships>',
  }
  names.forEach((name, i) => {
    const rows = [headers[name], ...examplesForTemplate[name]]
    files['xl/worksheets/sheet' + (i + 1) + '.xml'] = '<worksheet xmlns="' + ns + '"><sheetData>'
      + rows.map((row, index) => '<row r="' + (index + 1) + '">'
        + row.map((value, col) => '<c r="' + String.fromCharCode(65 + col) + (index + 1) + '" t="inlineStr"><is><t>'
          + value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;') + '</t></is></c>').join('') + '</row>').join('')
      + '</sheetData></worksheet>'
  })
  return zip(files)
}
