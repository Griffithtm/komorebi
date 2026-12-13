import { httpClient } from '../../../shared/api/httpClient.js'

const classrooms = '/api/v1/classes'
const identifier = (id) => encodeURIComponent(id)

function send(path, method, payload) {
  return httpClient(classrooms + path, {
    method,
    ...(payload === undefined ? {} : {
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  })
}

export function listClassrooms(role, signal) {
  return httpClient(classrooms + (role === 'teacher' ? '/teaching' : '/my'), { signal })
}

export function listPublicTeachers({ region, specialty }, signal) {
  const filters = new URLSearchParams()
  if (region) filters.set('region', region)
  if (specialty) filters.set('specialty', specialty)
  const query = filters.toString()
  return httpClient(`${classrooms}/teachers${query ? '?' + query : ''}`, { signal, credentials: 'omit' })
}

export function saveClassroom(details, id) {
  return id ? send('/' + identifier(id), 'PATCH', details) : send('', 'POST', details)
}

export function changeClassroom(id, action) {
  return send('/' + identifier(id) + '/' + action, 'POST')
}

export function joinClassroom(joinCode, consent) {
  return send('/join', 'POST', { join_code: joinCode, consent })
}

export function leaveClassroom(id) {
  return send('/' + identifier(id) + '/membership', 'DELETE')
}

const membersPath = (id) => '/' + identifier(id) + '/members'

export function listClassMembers(id, signal) {
  return httpClient(classrooms + membersPath(id), { signal })
}

export function removeClassMember(id, learnerId) {
  return send(membersPath(id) + '/' + identifier(learnerId), 'DELETE')
}

export function unblockClassMember(id, learnerId) {
  return send(membersPath(id) + '/' + identifier(learnerId) + '/unblock', 'POST')
}
