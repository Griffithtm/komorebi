import { acceptsStroke, inspectStroke } from './writingGrader.js'

export function writingFeedback(reference, index, points) {
  const result = inspectStroke(reference[index], points)
  if (result.accepted || reference.some((stroke, other) => other !== index && acceptsStroke(stroke, points)))
    return `Chưa đúng thứ tự. Hãy viết lại nét ${index + 1} trước khi sang nét khác.`
  if (result.failures.includes('DIRECTION')) return `Hướng nét ${index + 1} chưa khớp. Hãy kiểm tra điểm bắt đầu và chiều di chuyển.`
  if (result.failures.includes('LENGTH')) return `Nét ${index + 1} quá ngắn hoặc quá dài so với mẫu. Viết lại nét này.`
  if (result.failures.includes('POSITION')) return `Vị trí đầu hoặc cuối nét ${index + 1} chưa khớp. Dùng toàn bộ ô viết, tránh viết quá nhỏ hoặc lệch ô.`
  return `Hình dạng hoặc vị trí nét ${index + 1} chưa khớp. Viết lại nét này; không cần viết lại các nét đã đúng.`
}
