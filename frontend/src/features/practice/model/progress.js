import { useState } from 'react'
import { itemKey, items } from './library.js'

const storageKey = 'komorebi-demo-practice-v1'
const intervals = [1, 2, 4, 8, 16]
const rules = {
  trace: { xp: 2, countsMastery: false },
  writing: { xp: 10, countsMastery: true },
  quiz: { xp: 10, countsMastery: true },
  grammar: { xp: 5, countsMastery: true },
}
const formatter = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit' })

export function localDay(date = new Date()) {
  const values = Object.fromEntries(formatter.formatToParts(date).map(({ type, value }) => [type, value]))
  return [values.year, values.month, values.day].join('-')
}

export function shiftDay(day, days) {
  const date = new Date(day + 'T00:00:00Z')
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

export function seedProgress(today = localDay()) {
  const records = [
    ['kana:あ', 2], ['kana:ア', 1], ['kanji:日', 2],
    ['word:学校', 3], ['grammar:n5-wa-desu', 1],
  ].map(([key, level]) => [key, { level, due: today }])
  return { records: Object.fromEntries(records), days: {}, xpByItem: {}, xp: 0 }
}

export function updateProgress(data, result, day = localDay()) {
  const rule = rules[result.kind]
  if (!rule) return data
  const key = itemKey(result.item)
  const current = data.records[key] ?? { level: 0, due: null }
  const countsMastery = rule.countsMastery && result.item.countsForMastery !== false
  const advances = result.passed && (!current.level || current.due <= day)
  let next = current
  if (countsMastery && advances) {
    const level = Math.min(5, current.level + 1)
    next = { level, due: shiftDay(day, intervals[level - 1]) }
  } else if (countsMastery && !result.passed && current.level > 0) {
    next = { level: 1, due: shiftDay(day, 1) }
  }
  const daily = data.days[day] ?? { total: 0, passed: [], mastered: 0 }
  const todayXp = data.xpByItem[day] ?? {}
  const awards = todayXp[key] ?? 0
  const gainedXp = (result.passed || result.kind === 'trace') && awards < 3 ? rule.xp : 0
  const passed = countsMastery && result.passed ? [...new Set([...daily.passed, key])] : daily.passed
  return {
    records: next === current ? data.records : { ...data.records, [key]: next },
    xp: data.xp + gainedXp,
    xpByItem: gainedXp ? { ...data.xpByItem, [day]: { ...todayXp, [key]: awards + 1 } } : data.xpByItem,
    days: { ...data.days, [day]: { total: daily.total + 1, passed, mastered: daily.mastered + (next.level >= 4 && current.level < 4 ? 1 : 0) } },
  }
}

export function dueItems(data, day = localDay()) {
  return items.filter((item) => {
    const record = data.records[itemKey(item)]
    return record?.level > 0 && record.due <= day
  })
}

export function summarizeProgress(data, day = localDay()) {
  const dates = Object.keys(data.days).sort()
  let best = 0
  let run = 0
  let previous
  for (const date of dates) {
    run = previous && shiftDay(previous, 1) === date ? run + 1 : 1
    best = Math.max(best, run)
    previous = date
  }
  return {
    current: previous === day || previous === shiftDay(day, -1) ? run : 0,
    best,
    daily: data.days[day]?.passed.length ?? 0,
    level: Math.floor(data.xp / 500) + 1,
  }
}

export function levelProgress(data, level) {
  const entries = items.filter((item) => item.level === level && ['kanji', 'word'].includes(item.kind))
  const mastered = entries.filter((item) => (data.records[itemKey(item)]?.level ?? 0) >= 4).length
  return { mastered, total: entries.length, percent: entries.length ? Math.round(mastered / entries.length * 100) : 0 }
}

function readProgress() {
  try {
    const data = JSON.parse(localStorage.getItem(storageKey))
    if (data?.records && data?.days && data?.xpByItem && Number.isFinite(data.xp)) return data
  } catch { /* The sample still works without local storage. */ }
  return seedProgress()
}

export function usePracticeProgress(guest) {
  const [data, setData] = useState(() => guest ? seedProgress() : readProgress())
  function record(result) {
    if (guest) return
    const day = localDay()
    setData((previous) => {
      const next = updateProgress(previous, result, day)
      try { localStorage.setItem(storageKey, JSON.stringify(next)) } catch { /* Keep the session in memory. */ }
      return next
    })
  }
  return { data, record }
}
