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

  return { catalog, feedback, saveResource, removeResource }
}
