import { httpClient } from '../../../shared/api/httpClient.js'

export async function readWritingReference(itemId, signal) {
  if (!/^[1-9][0-9]*$/.test(itemId)) throw new Error('Mã chữ không hợp lệ.')
  const data = await httpClient('/api/v1/study/writing-reference?' + new URLSearchParams({ item_id: itemId }), { signal })
  if (data?.item_id !== itemId || !['KANA', 'KANJI'].includes(data.item_type) || typeof data.glyph !== 'string' ||
    ![data.reference_version, data.grader_version].every((v) => typeof v === 'string' && v.length > 0 && v.length <= 128) ||
    !Array.isArray(data.strokes) || data.strokes.length < 1 || data.strokes.length > 128 || data.strokes.some((s, i) =>
      s.index !== i || !Array.isArray(s.points) || s.points.length !== 32 || s.points.some((p) =>
        !Array.isArray(p) || p.length !== 2 || p.some((v) => !Number.isFinite(v) || v < 0 || v > 1)))) {
    throw new Error('Mẫu nét máy chủ không hợp lệ.')
  }
  return data
}

export async function saveWritingAttempt(input) {
  const data = await httpClient('/api/v1/study/writing-attempts', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input),
  })
  if (typeof data?.practice_attempt_id !== 'string' || !/^[1-9][0-9]*$/.test(data.practice_attempt_id) || data.client_attempt_id !== input.client_attempt_id ||
    data.item_id !== input.item_id || data.activity !== input.activity ||
    (input.activity === 'TRACE' ? data.is_passed !== null : typeof data.is_passed !== 'boolean') ||
    !Number.isInteger(data.stroke_error_count) || data.stroke_error_count < 0 || typeof data.used_hint !== 'boolean' ||
    ![0, 2, 10].includes(data.xp_awarded) || typeof data.practiced_at !== 'string' || !Number.isFinite(Date.parse(data.practiced_at))) {
    throw new Error('Chưa xác nhận được kết quả lưu. Hãy gửi lại cùng lượt.')
  }
  return data
}
