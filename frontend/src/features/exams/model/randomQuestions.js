export function chooseRandomQuestions(items, selected, topicId, count, random = Math.random) {
  if (!topicId || !Number.isSafeInteger(count) || count < 1) return null
  const candidates = items.filter((item) => !selected.has(item.value) && item.topics.length > 0
    && item.topics.every((topic) => topic === topicId))
  if (count > candidates.reduce((sum, item) => sum + item.topics.length, 0)) return null

  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    const current = candidates[i]
    candidates[i] = candidates[j]
    candidates[j] = current
  }
  if (candidates.every((item) => item.topics.length === 1)) {
    return candidates.slice(0, count).map((item) => item.value)
  }

  // A group must stay intact. Keep reachable counts to find an exact total.
  const reachable = new Map([[0, null]])
  for (const item of candidates) {
    for (const [total, path] of [...reachable]) {
      const next = total + item.topics.length
      if (next > count || reachable.has(next)) continue
      const nextPath = { value: item.value, previous: path }
      if (next === count) {
        const values = []
        for (let step = nextPath; step; step = step.previous) values.push(step.value)
        return values
      }
      reachable.set(next, nextPath)
    }
  }
  return null
}
