import { practiceHref } from './paths.js'

export function reviewHref(href, item) {
  if (item.item_type === 'KANA') return practiceHref(href, 'quiz', {
    type: 'kana', mode: 'READ', script: item.script, item_id: item.item_id,
  })
  if (!['N5', 'N4'].includes(item.level_code)) return null
  if (item.item_type === 'GRAMMAR') return practiceHref(href, 'grammar', {
    item: item.item_id, level: item.level_code, status: 'DUE',
  })
  if (!['KANJI', 'WORD'].includes(item.item_type)) return null
  return practiceHref(href, 'quiz', { type: 'vocabulary',
    mode: item.item_type === 'KANJI' ? 'KANJI_MEANING' : 'WORD_MEANING',
    level: item.level_code, item_id: item.item_id,
  })
}

export function mergeReviewItems(previous, incoming) {
  return [...new Map([...previous, ...incoming].map((item) => [item.item_id, item])).values()]
}
