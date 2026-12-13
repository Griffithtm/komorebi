import { kana, kanji, words, itemKey } from './library.js'
import { localDay } from './progress.js'

export const quizModes = [
  { id: 'kana-romaji', label: 'Kana → romaji', group: 'kana' },
  { id: 'kana-listen', label: 'Nghe → kana', group: 'kana' },
  { id: 'kanji-meaning', label: 'Kanji → nghĩa', group: 'kanji' },
  { id: 'kanji-word-reading', label: 'Từ có kanji → cách đọc', group: 'kanji' },
  { id: 'word-meaning', label: 'Từ → nghĩa', group: 'word' },
  { id: 'meaning-word', label: 'Nghĩa → từ', group: 'word' },
  { id: 'word-listen', label: 'Nghe → từ', group: 'word' },
]

const rules = {
  'kana-romaji': { source: kana, answer: 'romaji', prompt: 'glyph', japaneseOptions: false },
  'kana-listen': { source: kana, answer: 'glyph', audio: true, japaneseOptions: true },
  'kanji-meaning': { source: kanji, answer: 'meaning', prompt: 'glyph', japaneseOptions: false },
  'kanji-word-reading': { source: words, answer: 'reading', prompt: 'glyph', japaneseOptions: true },
  'word-meaning': { source: words, answer: 'meaning', prompt: 'glyph', japaneseOptions: false },
  'meaning-word': { source: words, answer: 'glyph', prompt: 'meaning', japaneseOptions: true },
  'word-listen': { source: words, answer: 'glyph', audio: true, japaneseOptions: true },
}

const similarKana = ['シツ', 'ソン', 'ルレ', 'わねれ', 'ぬめ', 'さき', 'はほ']
const rotate = (values, index) => [...values.slice(index), ...values.slice(0, index)]

function sameSound(left, right) {
  return left.kind === 'kana' ? left.romaji === right.romaji : left.reading === right.reading
}

function priority(record, day) {
  return record?.level > 0 && record.due <= day ? 0 : record?.level > 0 ? record.level : 6
}

export function pickMode(item) {
  if (item.kind === 'kanji') return 'kanji-meaning'
  if (item.kind === 'word') return 'word-meaning'
  return 'kana-romaji'
}

export function makeQuiz({ mode, level = 'N5', script = 'hiragana', count = 5, records = {}, itemId, today = localDay() }) {
  const rule = rules[mode]
  if (!rule || ![5, 10, 20].includes(count)) return []
  const pool = rule.source.filter((item) => rule.source === kana ? item.script === script : item.level === level)
  const ordered = [...pool].sort((left, right) => {
    if (left.id === itemId) return -1
    if (right.id === itemId) return 1
    return priority(records[itemKey(left)], today) - priority(records[itemKey(right)], today)
  })
  return ordered.slice(0, count).map((item, number) => {
    const answer = item[rule.answer]
    const candidateList = rotate(pool, (number * 7 + 5) % pool.length)
    const close = item.kind === 'kana' && similarKana.find((group) => group.includes(item.glyph))
    if (close) {
      candidateList.sort((left, right) => Number(close.includes(right.glyph)) - Number(close.includes(left.glyph)))
    }
    const wrong = []
    for (const other of candidateList) {
      if (other === item || other[rule.answer] === answer || wrong.includes(other[rule.answer])) continue
      if (rule.audio && sameSound(item, other)) continue
      wrong.push(other[rule.answer])
      if (wrong.length === 3) break
    }
    return {
      item,
      prompt: rule.audio ? 'Nghe và chọn đáp án phù hợp.' : item[rule.prompt],
      japanesePrompt: rule.prompt === 'glyph',
      japaneseOptions: rule.japaneseOptions,
      audio: rule.audio,
      options: rotate([answer, ...wrong], (number * 3 + 1) % 4),
      answer,
    }
  })
}
