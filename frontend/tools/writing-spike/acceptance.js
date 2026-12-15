// Offline evidence only. Never writes application data or approves the XP gate.
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { graderVersion, gradeAttempt } from '../../src/features/practice/model/writingGrader.js'
import { writingRequestPoints } from '../../src/features/practice/model/mouseWriting.js'

export const digest = (bytes) => createHash('sha256').update(bytes).digest('hex')
const traceKey = (s) => digest(JSON.stringify([s.glyph, s.strokes.map((t) => t.points)]))

function validate(corpus) {
  if (corpus?.format !== 'bf02-human-corpus-v1' || !Array.isArray(corpus.samples) || !corpus.samples.length)
    throw new Error('Corpus không hợp lệ hoặc rỗng.')
  const ids = new Set()
  for (const s of corpus.samples) {
    if (typeof s.sample_id !== 'string' || !s.sample_id || ids.has(s.sample_id) ||
      typeof s.glyph !== 'string' || [...s.glyph].length !== 1 || !Array.isArray(s.strokes) ||
      s.strokes.length < 1 || s.strokes.length > 128) throw new Error('ID/chữ/số nét không hợp lệ hoặc ID trùng.')
    ids.add(s.sample_id)
    for (const t of s.strokes) {
      if (t.pointer_type !== 'mouse' || !Array.isArray(t.points) || t.points.length < 2 || t.points.length > 100000 ||
        t.points.some((p) => !Array.isArray(p) || p.length !== 2 || p.some((v) => !Number.isFinite(v) || v < 0 || v > 1)) ||
        t.points.every((p) => p[0] === t.points[0][0] && p[1] === t.points[0][1]))
        throw new Error('Raw stroke cần là chuột, 2–100000 điểm hữu hạn trong [0,1], không có độ dài bằng 0.')
    }
  }
}

export function prepare(corpusBytes, calibrationBytes, referenceBytes) {
  const corpus = JSON.parse(corpusBytes)
  validate(corpus)
  return { corpus_sha256: digest(corpusBytes), calibration_sha256: digest(calibrationBytes),
    reference_sha256: digest(referenceBytes), grader_version: graderVersion,
    frozen_at: null, criteria_approved_by: null,
    minimum_recall: .9, minimum_specificity: .95,
    reviews: corpus.samples.map((s) => ({ sample_id: s.sample_id, label: null, reviewer: null })),
    note: 'Ngưỡng là đề xuất. Điền nhãn từ đánh giá thực tế; không suy từ dropdown. Cố định manifest trước khi chạy nghiệm thu.' }
}

export function evaluate(corpusBytes, calibrationBytes, referenceBytes, manifest) {
  const corpus = JSON.parse(corpusBytes), calibration = JSON.parse(calibrationBytes)
  validate(corpus)
  if (!Array.isArray(calibration?.samples)) throw new Error('Thiếu corpus calibration để kiểm trùng.')
  const reference = JSON.parse(referenceBytes), reasons = []
  for (const [key, bytes] of [['corpus_sha256', corpusBytes], ['calibration_sha256', calibrationBytes], ['reference_sha256', referenceBytes]])
    if (manifest[key] !== digest(bytes)) reasons.push('Hash không khớp: ' + key)
  if (manifest.grader_version !== graderVersion) reasons.push('Phiên bản bộ chấm không khớp.')
  if (typeof manifest.frozen_at !== 'string' || !Number.isFinite(Date.parse(manifest.frozen_at)) || Date.parse(manifest.frozen_at) > Date.now())
    reasons.push('Chưa có thời điểm cố định tập nghiệm thu hợp lệ.')
  if (typeof manifest.criteria_approved_by !== 'string' || !manifest.criteria_approved_by.trim()) reasons.push('Chưa ghi người duyệt tiêu chí.')
  for (const k of ['minimum_recall', 'minimum_specificity'])
    if (!Number.isFinite(manifest[k]) || manifest[k] <= 0 || manifest[k] > 1) reasons.push('Ngưỡng không hợp lệ: ' + k)
  const seen = new Set(), oldIds = new Set(calibration.samples.map((s) => s.sample_id))
  const oldTraces = new Set(calibration.samples.map(traceKey)), traces = new Set()
  const reviews = new Map()
  for (const r of manifest.reviews ?? []) {
    if (reviews.has(r.sample_id)) reasons.push('Nhãn trùng ID: ' + r.sample_id)
    reviews.set(r.sample_id, r)
  }
  for (const s of corpus.samples) {
    seen.add(s.sample_id)
    const key = traceKey(s)
    if (s.split !== 'holdout') reasons.push('Mẫu không thuộc holdout: ' + s.sample_id)
    if (oldIds.has(s.sample_id) || oldTraces.has(key)) reasons.push('Trùng calibration: ' + s.sample_id)
    if (traces.has(key)) reasons.push('Lặp tọa độ trong holdout: ' + s.sample_id)
    traces.add(key)
    const r = reviews.get(s.sample_id)
    if (!r || !['CORRECT', 'INCORRECT'].includes(r.label) || typeof r.reviewer !== 'string' || !r.reviewer.trim())
      reasons.push('Thiếu nhãn được xác minh/người đánh giá: ' + s.sample_id)
    if (!reference['kanjivg/' + s.glyph.codePointAt(0).toString(16).padStart(5, '0') + '.svg']) reasons.push('Thiếu mẫu chuẩn: ' + s.glyph)
  }
  if ([...reviews.keys()].some((id) => !seen.has(id))) reasons.push('Có nhãn ngoài corpus.')
  if (reasons.length) return { status: 'BLOCKED', quality_gate_approved: false, reasons }
  const rows = corpus.samples.map((s) => {
    const ref = reference['kanjivg/' + s.glyph.codePointAt(0).toString(16).padStart(5, '0') + '.svg']
    try {
      return { sample_id: s.sample_id, glyph: s.glyph, label: reviews.get(s.sample_id).label,
        ...gradeAttempt(ref, s.strokes.map((t) => ({ type: 'STROKE', points: writingRequestPoints(t.points) }))) }
    } catch (error) { return { sample_id: s.sample_id, error: error.message } }
  })
  if (rows.some((r) => r.error)) return { status: 'BLOCKED', quality_gate_approved: false, reasons: ['Replay có lỗi; xem rows.'], rows }
  const count = (label, accepted) => rows.filter((r) => r.label === label && r.is_passed === accepted).length
  const tp = count('CORRECT', true), fn = count('CORRECT', false), fp = count('INCORRECT', true), tn = count('INCORRECT', false)
  if (!tp && !fn || !fp && !tn) return { status: 'BLOCKED', quality_gate_approved: false, reasons: ['Cần cả mẫu đúng và mẫu sai.'] }
  const metrics = { accuracy: (tp + tn) / rows.length, precision: tp + fp ? tp / (tp + fp) : null,
    recall: tp / (tp + fn), specificity: tn / (tn + fp), false_acceptance_rate: fp / (fp + tn), false_rejection_rate: fn / (tp + fn) }
  return { status: 'MEASURED', quality_gate_approved: false, grader_version: graderVersion,
    corpus_sha256: digest(corpusBytes), confusion_matrix: { tp, fn, fp, tn }, metrics,
    proposed_criteria_met: metrics.recall >= manifest.minimum_recall && metrics.specificity >= manifest.minimum_specificity && rows.every((r) => !r.is_passed || r.complete),
    limitations: 'MEASURED không phải ACCEPTED. Metadata không chứng minh độc lập bằng mật mã; cần người phụ trách kiểm nguồn và duyệt báo cáo. Chưa tự kiểm đủ 10 Kana + 10 Kanji hoặc parity C#.', rows }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const [mode, corpusPath, calibrationPath, manifestPath] = process.argv.slice(2)
    if (!['prepare', 'evaluate'].includes(mode) || !corpusPath || !calibrationPath || mode === 'evaluate' && !manifestPath)
      throw new Error('Dùng: acceptance.js prepare|evaluate corpus.json calibration.json [manifest.json]')
    const inputs = [readFileSync(corpusPath), readFileSync(calibrationPath),
      readFileSync(new URL('../../../backend/src/Komorebi.Infrastructure/Practice/writing-references.json', import.meta.url))]
    const result = mode === 'prepare' ? prepare(...inputs) : evaluate(...inputs, JSON.parse(readFileSync(manifestPath)))
    process.stdout.write(JSON.stringify(result, null, 2) + '\n')
    if (result.status === 'BLOCKED' || result.proposed_criteria_met === false) process.exitCode = 1
  } catch (error) { process.stderr.write(error.message + '\n'); process.exitCode = 1 }
}
