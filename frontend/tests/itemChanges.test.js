import assert from 'node:assert/strict'
import test from 'node:test'
import { itemChanges, onlyChanged, canRevertChange } from '../src/features/dictionary/model/itemChanges.js'

const common = { meanings: ' học; việc học ;; ', meaning_en: ' ', topic_id: '' }

test('kanji gửi đủ trường kanji, tách nghĩa theo dấu ; và đổi ô trống thành null', () => {
  assert.deepEqual(itemChanges('KANJI', { ...common, verified: 'on', han_viet: 'HỌC', onyomi: 'ガク', kunyomi: '', radical: '子', stroke_count: '8' }), {
    meanings_vi: ['học', 'việc học'], meaning_vi_verified: true, meaning_en: null, topic_id: null,
    han_viet: 'HỌC', onyomi: 'ガク', kunyomi: null, radical: '子', stroke_count: 8,
  })
})

test('từ giữ nguồn câu cũ, bỏ câu bị xóa trắng và thêm câu mới với nguồn SELF', () => {
  const old = [
    { sentence_ja: '学校へ行きます。', meaning_vi: 'Tôi đi học.', source: 'TATOEBA', source_ref: '123' },
    { sentence_ja: 'これは学校です。', meaning_vi: null, source: 'SELF', source_ref: null },
  ]
  const changes = itemChanges('WORD', {
    ...common, topic_id: '5', reading: 'がっこう', furigana: '', part_of_speech: 'danh từ',
    sentence_0: '学校へ行きます。', example_meaning_0: 'Tôi đi học.', sentence_1: ' ', example_meaning_1: '',
    sentence_2: '学校が好きです。', example_meaning_2: '',
  }, old)
  assert.equal(changes.meaning_vi_verified, false)
  assert.equal(changes.topic_id, '5')
  assert.equal('han_viet' in changes, false)
  assert.deepEqual(changes.examples, [
    old[0],
    { sentence_ja: '学校が好きです。', meaning_vi: null, source: 'SELF', source_ref: null },
  ])
})

test('hàng câu mới có nghĩa mà thiếu câu vẫn được gửi để backend báo lỗi', () => {
  const values = { ...common, reading: 'がっこう', furigana: '', part_of_speech: '', sentence_0: ' ', example_meaning_0: 'Tôi đi học.' }
  assert.deepEqual(itemChanges('WORD', values).examples, [{ sentence_ja: '', meaning_vi: 'Tôi đi học.', source: 'SELF', source_ref: null }])
})

test('chỉ gửi trường đã đổi so với lúc mở form', () => {
  const kanji = { ...common, verified: undefined, han_viet: 'HỌC', onyomi: 'ガク', kunyomi: 'まな.ぶ', radical: '子', stroke_count: '8' }
  const before = itemChanges('KANJI', kanji)
  assert.deepEqual(onlyChanged(before, itemChanges('KANJI', { ...kanji, verified: 'on' })), { meaning_vi_verified: true })
  assert.deepEqual(onlyChanged(before, itemChanges('KANJI', kanji)), {})
})
// BR-19: đổi cấp và bỏ chủ đề cũ phải cùng nằm trong một PATCH.
test('đổi cấp chỉ gửi cấp mới và chủ đề đã bỏ', () => {
  const values = { ...common, level: 'N4', topic_id: '7', reading: 'がっこう', furigana: '', part_of_speech: '' }
  assert.deepEqual(onlyChanged(itemChanges('WORD', values), itemChanges('WORD', { ...values, level: 'N5', topic_id: '' })), {
    level: 'N5', topic_id: null,
  })
})

// BR-20: các dòng không được backend hỗ trợ phải không có nút hoàn tác.
test('ẩn hoàn tác câu ví dụ và giá trị cũ rỗng của trường bắt buộc', () => {
  assert.equal(canRevertChange({ field_name: 'EXAMPLE', old_value: 'câu cũ' }), false)
  for (const field_name of ['MEANING_VI', 'LEVEL', 'READING']) {
    for (const old_value of [null, '', '  ']) assert.equal(canRevertChange({ field_name, old_value }), false)
  }
  assert.equal(canRevertChange({ field_name: 'MEANING_VI', old_value: ' ; ' }), false)
  assert.equal(canRevertChange({ field_name: 'MEANING_VI', old_value: 'a; b' }), true)
  assert.equal(canRevertChange({ field_name: 'LEVEL', old_value: 'N4' }), true)
  assert.equal(canRevertChange({ field_name: 'MEANING_EN', old_value: null }), true)
})
