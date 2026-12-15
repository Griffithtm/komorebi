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

const itemPath = (target) => root + '/' + (target.kind === 'QUESTION' ? 'questions' : 'question-groups')
  + '/' + encodeURIComponent(target.id)

export function getQuestionModerationDetail({ target, signal }) {
  return httpClient(itemPath(target), { signal })
}

export function changeQuestionModeration({ target, action, reason }) {
  const body = action === 'hide' ? { reason } : undefined
  return httpClient(itemPath(target) + '/' + encodeURIComponent(action), {
    method: 'POST',
    ...(body === undefined ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
  })
}
