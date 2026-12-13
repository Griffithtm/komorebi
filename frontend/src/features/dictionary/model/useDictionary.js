import { useState } from 'react'
import { dictionaryKinds, freshId, readCatalog, saveCatalog, safeResourceUrl } from './catalog.js'
import { applyImport, inspectImport } from './importEntries.js'

function formValues(event) {
  event.preventDefault()
  return Object.fromEntries(new FormData(event.currentTarget))
}

export function useDictionary(role, onNotice) {
  const [catalog, setCatalog] = useState(readCatalog)
  const [feedback, setFeedback] = useState('')
  const [checks, setChecks] = useState([])

  function commit(next, message) {
    saveCatalog(next)
    setCatalog(next)
    setFeedback(message)
  }

  async function chooseFile(event) {
    const file = event.target.files?.[0]
    setChecks([])
    setFeedback('')
    if (!file) return
    if (file.size > 1_000_000) {
      setFeedback('Tệp mẫu phải nhỏ hơn 1 MB.')
      return
    }
    try {
      setChecks(inspectImport(await file.text(), file.name, catalog.topics))
    } catch (error) {
      setFeedback(error instanceof SyntaxError ? 'Tệp JSON không đúng định dạng mảng.' : error.message)
    }
  }

  function importChecked() {
    if (role !== 'content-manager') return
    const valid = checks.filter((item) => !item.error)
    if (!valid.length) return
    commit(applyImport(catalog, valid), `Đã xử lý ${valid.length} dòng hợp lệ. Dòng lỗi và mục đã sửa tay hoặc xác nhận được giữ nguyên.`)
    setChecks([])
  }

  function saveEntry(event, id) {
    const fields = formValues(event)
    const previous = catalog.entries.find((item) => item.id === id)
    const meaning = String(fields.meaning ?? '').trim()
    if (role !== 'content-manager' || !previous || !meaning) return
    if (!catalog.topics.some((item) => item.id === fields.topicId && item.level === previous.level)) {
      setFeedback('Chọn chủ đề cùng cấp với mục từ.')
      return
    }
    const next = {
      ...previous, meaning, han: String(fields.han ?? '').trim(), topicId: fields.topicId,
      example: String(fields.example ?? '').trim(), exampleReading: String(fields.exampleReading ?? '').trim(),
      mnemonic: String(fields.mnemonic ?? '').trim(), verified: previous.verified || fields.verified === 'on', manual: true,
    }
    const history = { id: freshId('change'), itemId: id, before: previous.meaning, after: next.meaning, action: 'Biên tập viên cập nhật', date: Date.now() }
    commit({ ...catalog, entries: catalog.entries.map((item) => item.id === id ? next : item), history: [history, ...catalog.history] }, 'Đã cập nhật mục từ và ghi vào lịch sử mẫu.')
  }

  function saveTopic(event, id) {
    const fields = formValues(event)
    const name = String(fields.name ?? '').trim()
    const existing = catalog.topics.find((item) => item.id === id)
    const level = existing?.level ?? fields.level
    if (role !== 'content-manager' || !name || !['N5', 'N4'].includes(level)) return
    if (catalog.topics.some((item) => item.level === level && item.name.toLowerCase() === name.toLowerCase() && item.id !== id)) {
      setFeedback('Tên chủ đề đã có trong cấp này.')
      return
    }
    const topics = existing ? catalog.topics.map((item) => item.id === id ? { ...item, name } : item) :
      [...catalog.topics, { id: freshId('topic'), name, level }]
    commit({ ...catalog, topics }, 'Đã lưu chủ đề.')
    if (!existing) event.currentTarget.reset()
  }

  function moveTopic(id, direction) {
    if (role !== 'content-manager') return
    const topics = [...catalog.topics]
    const source = topics.findIndex((topic) => topic.id === id)
    if (source < 0) return
    const sameLevel = topics.map((topic, index) => topic.level === topics[source].level ? index : -1).filter((index) => index >= 0)
    const target = sameLevel[sameLevel.indexOf(source) + direction]
    if (target === undefined) return
    ;[topics[source], topics[target]] = [topics[target], topics[source]]
    commit({ ...catalog, topics }, 'Đã cập nhật thứ tự trong cấp.')
  }

  function submitReport(event, preset) {
    const values = formValues(event)
    const entry = catalog.entries.find((item) => item.id === values.target || item.id === preset.target)
    const kind = entry?.kind ?? (preset.target ? preset.kind : values.kind)
    const target = entry?.id ?? (preset.target || String(values.target ?? '').trim())
    const description = String(values.description ?? '').trim()
    if (role !== 'learner' || !Object.hasOwn(dictionaryKinds, kind) || !target || !description) return
    if (catalog.reports.some((item) => item.kind === kind && item.target === target && item.status === 'OPEN')) {
      setFeedback('Nội dung này đã có báo lỗi đang chờ xử lý.')
      return
    }
    const report = { id: freshId('report'), kind, target, label: entry?.text ?? (preset.label || target), description, status: 'OPEN', note: '' }
    commit({ ...catalog, reports: [report, ...catalog.reports] }, 'Đã gửi báo lỗi trong bản xem trước.')
    event.currentTarget.reset()
  }

  function resolveReport(event, report, status) {
    const values = formValues(event)
    const allowedRole = ['kanji', 'word'].includes(report.kind) ? 'content-manager' : 'admin'
    const note = String(values.note ?? '').trim()
    if (role !== allowedRole || !note || report.status !== 'OPEN') return
    commit({ ...catalog, reports: catalog.reports.map((item) => item.id === report.id ? { ...item, status, note } : item) }, 'Đã lưu kết quả xử lý mẫu.')
    onNotice?.({ audience: 'learner', message: `Báo lỗi ${report.label} đã được xử lý: ${note}` })
  }

  function saveResource(event) {
    const fields = formValues(event)
    const url = safeResourceUrl(fields.url)
    const title = String(fields.title ?? '').trim()
    const source = String(fields.source ?? '').trim()
    if (role !== 'content-manager' || !title || !source || !['N5', 'N4'].includes(fields.level)) return
    if (!url) {
      setFeedback('Đường dẫn tham khảo phải dùng HTTP hoặc HTTPS.')
      return
    }
    commit({ ...catalog, resources: [...catalog.resources, { id: freshId('resource'), title, source, url, level: fields.level }] }, 'Đã thêm tài nguyên mẫu.')
    event.currentTarget.reset()
  }

  function removeResource(id) {
    if (role !== 'content-manager') return
    commit({ ...catalog, resources: catalog.resources.filter((item) => item.id !== id) }, 'Đã gỡ tài nguyên khỏi danh sách mẫu.')
  }

  return { catalog, feedback, checks, chooseFile, importChecked, saveEntry, saveTopic, moveTopic, submitReport, resolveReport, saveResource, removeResource }
}
