const kanjiFields = ['han_viet', 'onyomi', 'kunyomi', 'radical']
const wordFields = ['reading', 'furigana', 'part_of_speech']

// Đổi giá trị form Biên tập thành thân PATCH. Gửi đủ mọi trường của loại mục:
// backend chỉ ghi lịch sử cho trường thật sự đổi, nên trường giữ nguyên không sinh dòng lịch sử.
export function itemChanges(kind, values, oldExamples = []) {
  const changes = {
    meanings_vi: values.meanings.split(';').map((meaning) => meaning.trim()).filter(Boolean),
    meaning_vi_verified: values.verified === 'on',
    meaning_en: values.meaning_en.trim() || null,
    topic_id: values.topic_id || null,
  }
  for (const field of kind === 'KANJI' ? kanjiFields : wordFields) changes[field] = values[field].trim() || null
  if (kind === 'KANJI' && values.stroke_count) changes.stroke_count = Number(values.stroke_count)
  if (kind === 'WORD') {
    // Hàng i của form ứng với câu cũ thứ i (thêm một hàng trống để thêm câu). Xóa trắng câu = bỏ câu đó.
    // Câu cũ giữ nguồn của nó (Tatoeba vẫn ghi nguồn); câu mới là SELF.
    changes.examples = [...oldExamples, null].flatMap((old, index) => {
      const sentence = values[`sentence_${index}`]?.trim()
      if (!sentence) return []
      return [{ sentence_ja: sentence, meaning_vi: values[`example_meaning_${index}`]?.trim() || null,
        source: old?.source ?? 'SELF', source_ref: old?.source_ref ?? null }]
    })
  }
  return changes
}
