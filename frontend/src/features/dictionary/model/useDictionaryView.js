import { useState } from 'react'
import { reportQuery, searchEntries } from './catalog.js'

export function useDictionaryView(catalog) {
  const [query, setQuery] = useState('')
  const [kind, setKind] = useState('')
  const [level, setLevel] = useState('')
  const [selected, setSelected] = useState('')
  const [topicId, setTopicId] = useState('')
  const entries = searchEntries(catalog.entries, { query, kind, level })
  const entry = entries.find((item) => item.id === selected) ?? entries[0]
  const topics = catalog.topics.filter((item) => !level || item.level === level)
  const topic = topics.find((item) => item.id === topicId) ?? topics[0]
  const topicItems = topic ? catalog.entries.filter((item) => item.topicId === topic.id) : []

  return {
    query, kind, level, entries, entry, topics, topic, topicItems,
    preset: reportQuery(globalThis.location?.search),
    setQuery: (event) => setQuery(event.target.value),
    setKind: (event) => setKind(event.target.value),
    setLevel: (event) => setLevel(event.target.value),
    setTopicId: (event) => setTopicId(event.target.value),
    selectEntry: setSelected,
  }
}
