import { getAccount } from '../../account/index.js'
import { loadDictionary, dictionaryTopicsPath } from '../../dictionary/index.js'
import { listAssignments } from '../../classes/index.js'

function checked(name, data) {
  const stringId = (value) => typeof value === 'string' && /^[1-9][0-9]*$/.test(value)
  const valid = name === 'account' ? data && [null, 'INTRO', 'N5', 'N4'].includes(data.current_level) :
    Array.isArray(data?.items) && data.items.every((item) => name === 'topics'
      ? stringId(item?.id) && typeof item.name === 'string' && ['N5', 'N4'].includes(item.level) &&
        Number.isInteger(item.sort_order) && item.sort_order > 0 && Number.isInteger(item.item_count) && item.item_count >= 0
      : stringId(item?.id) && typeof item.title === 'string' && typeof item.class_name === 'string' &&
        ['OPEN', 'CLOSED'].includes(item.status) && ['NOT_STARTED', 'IN_PROGRESS', 'SUBMITTED', 'MISSED'].includes(item.submission_status) &&
        typeof item.due_at === 'string' && Number.isFinite(Date.parse(item.due_at)))
  if (!valid) throw new Error('Máy chủ trả dữ liệu ' + ({ account: 'tài khoản', topics: 'chủ đề', assignments: 'bài giao' })[name] + ' không hợp lệ.')
  return data
}

export async function readDashboardContext(signal) {
  const results = await Promise.allSettled([
    getAccount(signal).then((data) => checked('account', data)),
    loadDictionary(dictionaryTopicsPath(), signal).then((data) => checked('topics', data)),
    listAssignments('learner', signal).then((data) => checked('assignments', data)),
  ])
  return Object.fromEntries(['account', 'topics', 'assignments'].map((name, index) => [name,
    results[index].status === 'fulfilled' ? { data: results[index].value } : { error: results[index].reason },
  ]))
}
