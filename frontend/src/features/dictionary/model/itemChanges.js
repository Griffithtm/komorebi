export const itemChangeLabels = {
  MEANING_VI: 'Nghĩa tiếng Việt', MEANING_EN: 'Nghĩa tiếng Anh', MEANING_VI_VERIFIED: 'Xác nhận nghĩa', ONYOMI: 'Âm On',
  KUNYOMI: 'Âm Kun', HAN_VIET: 'Hán-Việt', READING: 'Cách đọc', FURIGANA: 'Furigana', LEVEL: 'Cấp', TOPIC: 'Chủ đề',
  STROKE_COUNT: 'Số nét', RADICAL: 'Bộ thủ', PART_OF_SPEECH: 'Từ loại', EXAMPLE: 'Câu ví dụ',
}

const kanjiFields = ['han_viet', 'onyomi', 'kunyomi', 'radical']
const wordFields = ['reading', 'furigana', 'part_of_speech']

// Chỉ giữ trường người dùng đã đổi trên form. Gửi cả trường không đổi sẽ ghi đè giá trị
// người khác (hoặc lần nhập tệp, xử lý báo lỗi) vừa lưu sau khi form được mở.
export function onlyChanged(before, after) {
  return Object.fromEntries(Object.entries(after).filter(([key, value]) => JSON.stringify(value) !== JSON.stringify(before[key])))
}

// Đổi giá trị form Biên tập thành đủ mọi trường của loại mục, dạng thân PATCH.
export function itemChanges(kind, values, oldExamples = []) {
  const changes = {
    meanings_vi: values.meanings.split(';').map((meaning) => meaning.trim()).filter(Boolean),
    meaning_vi_verified: values.verified === 'on',
    meaning_en: values.meaning_en.trim() || null,
    topic_id: values.topic_id || null,
  }
  if (values.level) changes.level = values.level
  for (const field of kind === 'KANJI' ? kanjiFields : wordFields) changes[field] = values[field].trim() || null
  if (kind === 'KANJI' && values.stroke_count) changes.stroke_count = Number(values.stroke_count)
  if (kind === 'WORD') {
    // Hàng i của form ứng với câu cũ thứ i (thêm một hàng trống để thêm câu). Xóa trắng câu = bỏ câu đó.
    // Câu cũ giữ nguồn của nó (Tatoeba vẫn ghi nguồn); câu mới là SELF.
    // Hàng mới có nghĩa mà thiếu câu vẫn được gửi để backend báo lỗi, thay vì lặng lẽ bỏ nghĩa đó.
    changes.examples = [...oldExamples, null].flatMap((old, index) => {
      const sentence = values[`sentence_${index}`]?.trim()
      const meaning = values[`example_meaning_${index}`]?.trim() || null
      if (!sentence && (old || !meaning)) return []
      return [{ sentence_ja: sentence, meaning_vi: meaning,
        source: old?.source ?? 'SELF', source_ref: old?.source_ref ?? null }]
    })
  }
  return changes
}

// BR-20: ẩn hoàn tác câu ví dụ và giá trị cũ rỗng của các trường bắt buộc.
export function canRevertChange(change) {
  if (change.field_name === 'EXAMPLE') return false
  if (change.field_name === 'MEANING_VI') return Boolean(change.old_value?.split(';').some((meaning) => meaning.trim()))
  return !['LEVEL', 'READING'].includes(change.field_name) || Boolean(change.old_value?.trim())
}
