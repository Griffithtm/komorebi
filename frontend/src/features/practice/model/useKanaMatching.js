import { useEffect, useState } from 'react'

export function shuffleKana(items) {
  const shuffled = items.slice()
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
  }
  return shuffled
}

export function matchingPairs(items) {
  const pairs = []
  for (const item of shuffleKana(items)) {
    if (typeof item.id !== 'string' || typeof item.glyph !== 'string' || !item.glyph.trim() ||
      typeof item.romaji !== 'string' || !item.romaji.trim()) continue
    if (pairs.some((pair) => pair.id === item.id || pair.glyph === item.glyph || pair.romaji === item.romaji)) continue
    pairs.push(item)
    if (pairs.length === 6) break
  }
  return pairs
}

function newRound(items) {
  const kana = matchingPairs(items)
  return { kana, romaji: shuffleKana(kana), matched: [], selected: {}, mistakes: 0,
    started: null, elapsed: 0, lastMatch: null, message: 'Chọn một chữ Kana và cách đọc tương ứng.' }
}

export function useKanaMatching(items) {
  const [round, setRound] = useState(() => newRound(items))
  const complete = round.kana.length > 0 && round.matched.length === round.kana.length
  useEffect(() => {
    if (round.started === null || complete) return undefined
    const timer = setInterval(() => setRound((value) => ({ ...value,
      elapsed: Math.floor((Date.now() - value.started) / 1000) })), 1000)
    return () => clearInterval(timer)
  }, [round.started, complete])

  function choose(side, id) {
    setRound((value) => {
      if (value.matched.includes(id)) return value
      const selected = { ...value.selected, [side]: value.selected[side] === id ? null : id }
      const next = { ...value, selected, started: value.started ?? Date.now() }
      if (!selected.kana || !selected.romaji) return next
      if (selected.kana !== selected.romaji) return { ...next, selected: {}, mistakes: value.mistakes + 1,
        message: 'Chưa đúng. Hãy thử ghép lại.' }
      const lastMatch = value.kana.find((item) => item.id === id)
      const matched = [...value.matched, id]
      return { ...next, selected: {}, matched, lastMatch,
        elapsed: Math.floor((Date.now() - next.started) / 1000),
        message: matched.length === value.kana.length ? 'Hoàn thành! Bạn đã ghép đúng tất cả các cặp.' : `Đúng: ${lastMatch.glyph} — ${lastMatch.romaji}.` }
    })
  }

  return { ...round, complete, choose, restart: () => setRound(newRound(items)) }
}
