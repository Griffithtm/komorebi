export const vocabularyModes = [
  ['KANJI_MEANING', 'Xem kanji, chọn nghĩa'],
  ['WORD_READING', 'Xem từ có kanji, chọn cách đọc'],
  ['WORD_MEANING', 'Xem từ, chọn nghĩa'],
  ['MEANING_WORD', 'Xem nghĩa, chọn từ'],
  ['LISTEN_WORD', 'Nghe, chọn từ'],
]

export function resolveQuizSettings(search) {
  const query = new URLSearchParams(search)
  const type = query.get('type')
  const requestedMode = query.get('mode')
  const legacyMode = requestedMode === 'kanji-meaning' ? 'KANJI_MEANING'
    : requestedMode === 'word-meaning' ? 'WORD_MEANING' : null
  const vocabulary = type === 'vocabulary' || type !== 'kana' && legacyMode !== null
  const mode = legacyMode ?? requestedMode

  return {
    kind: vocabulary ? 'vocabulary' : 'kana',
    mode: vocabulary
      ? vocabularyModes.some(([id]) => id === mode) ? mode : 'KANJI_MEANING'
      : requestedMode === 'LISTEN' ? 'LISTEN' : 'READ',
    level: query.get('level') === 'N4' ? 'N4' : 'N5',
  }
}
