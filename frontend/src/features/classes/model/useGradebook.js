import { useEffect, useRef, useState } from 'react'
import { readGradebook, saveGradebookComment } from '../api/gradebookApi.js'
import { csvFields } from './classStore.js'
import { formatDeadline } from './classView.js'
import { submissionStatusLabels } from './useLiveAssignments.js'

export function learnerGradeName(row) {
  return row.learner_name + (row.membership_status === 'ACTIVE' ? '' : ' (Đã rời lớp)')
}

export function downloadGradebook(gradebook) {
  const content = [
    csvFields(['Học viên', 'Trạng thái', 'Nộp trễ', 'Điểm thi thử /180', 'Chuỗi ngày học', 'N5 (%)', 'N4 (%)', 'Thời điểm nộp', 'Nhận xét']),
    ...gradebook.items.map((row) => csvFields([
      learnerGradeName(row), submissionStatusLabels[row.submission_status], row.is_late ? 'Có' : '', row.exam_score, row.progress?.current_streak,
      row.progress?.n5_percent, row.progress?.n4_percent,
      row.submitted_at && formatDeadline(row.submitted_at), row.feedback.comment,
    ])),
  ].join('\r\n')
  const url = URL.createObjectURL(new Blob(['\ufeff', content], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'komorebi-bang-diem-' + gradebook.assignment_id + '.csv'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 0)
}

const loading = { loading: true, data: null, error: null }
const idle = { busy: false, error: null, message: '' }

export function useGradebook(classId, assignmentId) {
  const [state, setState] = useState(loading)
  const [revision, setRevision] = useState(0)
  const [feedback, setFeedback] = useState(idle)
  const busy = useRef(false)

  useEffect(() => {
    const controller = new AbortController()
    readGradebook(classId, assignmentId, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setState({ loading: false, data, error: null })
      })
      .catch((error) => {
        if (!controller.signal.aborted) setState({ loading: false, data: null, error })
      })
    return () => controller.abort()
  }, [classId, assignmentId, revision])

  async function save(event, learnerId) {
    event.preventDefault()
    if (busy.current) return
    const comment = String(new FormData(event.currentTarget).get('comment') ?? '').trim()
    busy.current = true
    setFeedback({ ...idle, busy: true })
    try {
      const result = await saveGradebookComment(classId, assignmentId, learnerId, comment || null)
      setState((current) => ({ ...current, data: { ...current.data, items: current.data.items.map((row) =>
        row.learner_id === learnerId ? { ...row, feedback: result } : row) } }))
      setFeedback({ ...idle, message: comment ? 'Đã lưu nhận xét.' : 'Đã xóa nhận xét.' })
      return true
    } catch (error) {
      setFeedback({ ...idle, error })
      return false
    } finally {
      busy.current = false
    }
  }

  return { ...state, feedback, save, retry: () => { setState(loading); setRevision((n) => n + 1) } }
}
