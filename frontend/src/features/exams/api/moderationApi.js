import { httpClient } from '../../../shared/api/httpClient.js'

const root = '/api/v1/content-moderation'
const path = ({ kind, id }) => root + '/' + encodeURIComponent(kind) + '/' + encodeURIComponent(id)

export function listModeration({ state, source, page, signal }) {
  const query = new URLSearchParams({ state, page })
  if (source) query.set('source', source)
  return httpClient(root + '?' + query, { signal })
}

export function getModerationDetail({ entry, signal }) {
  return httpClient(path(entry), { signal })
}

export function changeModeration({ entry, action, reason }) {
  return httpClient(path(entry) + '/' + encodeURIComponent(action), {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ reason }),
  })
}
