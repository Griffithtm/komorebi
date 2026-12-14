import { httpClient } from '../../../shared/api/httpClient.js'

export async function listPublishedExams({ level, examType, signal }) {
  const query = new URLSearchParams()
  if (level) query.set('level', level)
  if (examType) query.set('exam_type', examType)
  const result = await httpClient('/api/v1/exams' + (query.size ? '?' + query : ''), { signal })
  if (!Array.isArray(result?.items)) throw new Error('Máy chủ trả kho đề không hợp lệ.')
  return result.items
}
