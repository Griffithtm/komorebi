import { useEffect, useState } from 'react'
import { listPublicTeachers } from '../api/classesApi.js'

const emptyFilters = { region: '', specialty: '' }
const loading = { state: 'loading', items: [], error: null }

export function useTeacherDirectory() {
  const [filters, setFilters] = useState(emptyFilters)
  const [result, setResult] = useState(loading)

  useEffect(() => {
    const controller = new AbortController()
    listPublicTeachers(filters, controller.signal)
      .then(({ items }) => {
        if (!controller.signal.aborted) setResult({ state: 'ready', items, error: null })
      })
      .catch((error) => {
        if (!controller.signal.aborted) setResult({ state: 'error', items: [], error })
      })
    return () => controller.abort()
  }, [filters])

  function search(event) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    setResult(loading)
    setFilters({ region: String(fields.get('region')).trim(), specialty: String(fields.get('specialty')).trim() })
  }

  return {
    ...result,
    filtered: Boolean(filters.region || filters.specialty),
    search,
    retry: () => {
      setResult(loading)
      setFilters((current) => ({ ...current }))
    },
  }
}

export function teacherContactHref(channel) {
  const contact = channel.trim()
  if (/^https?:\/\/[^\s\\]+$/i.test(contact)) {
    try {
      const url = new URL(contact)
      if (!url.username && !url.password) return url.href
    } catch {
      return null
    }
  }

  const email = contact.replace(/^mailto:/i, '')
  if (/^[a-z0-9._+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(email)) return `mailto:${email}`

  const phone = contact.replace(/^tel:/i, '')
  if (/^\+?[\d .()-]+$/.test(phone)) {
    const dial = phone.replace(/[^+\d]/g, '')
    if (/^\+?\d{7,15}$/.test(dial)) return `tel:${dial}`
  }
  return null
}
