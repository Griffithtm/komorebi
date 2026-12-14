import { useState } from 'react'
import { freshId, readCatalog, saveCatalog, safeResourceUrl } from './catalog.js'

function formValues(event) {
  event.preventDefault()
  return Object.fromEntries(new FormData(event.currentTarget))
}

export function useDictionary(role) {
  const [catalog, setCatalog] = useState(readCatalog)
  const [feedback, setFeedback] = useState('')

  function commit(next, message) {
    saveCatalog(next)
    setCatalog(next)
    setFeedback(message)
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

  return { catalog, feedback, saveTopic, moveTopic, saveResource, removeResource }
}
