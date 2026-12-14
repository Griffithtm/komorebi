export function currentLevelScopes(scopes, level) {
  return scopes.filter((scope) => level === 'INTRO'
    ? scope.scope_type === 'KANA_TABLE'
    : scope.scope_type === 'LEVEL' && scope.scope_key === level)
}

export function currentTopic(scopes, topics, level) {
  if (!['N5', 'N4'].includes(level)) return null
  const ordered = topics.filter((topic) => topic.level === level && topic.item_count > 0)
    .slice().sort((a, b) => a.sort_order - b.sort_order)
  for (const topic of ordered) {
    const progress = scopes.find((scope) => scope.scope_type === 'TOPIC' && scope.scope_key === topic.id)
    if (progress && progress.percent < 100) return { ...progress, name: topic.name }
  }
  return null
}

export function pendingAssignments(items) {
  return items.filter((item) => item.status === 'OPEN' &&
    ['NOT_STARTED', 'IN_PROGRESS'].includes(item.submission_status))
    .slice().sort((a, b) => Date.parse(a.due_at) - Date.parse(b.due_at))
}

export const formatDashboardDeadline = (value) => new Intl.DateTimeFormat('vi-VN', {
  timeZone: 'Asia/Ho_Chi_Minh', dateStyle: 'short', timeStyle: 'short',
}).format(new Date(value))
