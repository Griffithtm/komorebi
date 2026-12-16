import { useEffect, useRef, useState } from 'react'
import * as api from '../api/classActivityApi.js'
import { applicationStatus, formatDeadline, vietnamLocalToIso } from './classView.js'
import { submissionStatusLabels, liveAssignmentTypes } from './useLiveAssignments.js'

export const teacherReports = {
  assignmentResults: 'Theo bài giao', memberOverview: 'Theo học viên', followUp: 'Cần hỗ trợ',
  weeklyActivity: 'Theo tuần', examBreakdown: 'Kết quả thi thử', commentLog: 'Sổ nhận xét',
  contentWarnings: 'Nội dung bị ẩn',
}
export const learnerReports = {
  deadlineCalendar: 'Lịch hạn nộp', myFeedback: 'Nhận xét của giáo viên', myExamResults: 'Điểm từng phần',
}

const headings = {
  teacher: 'Giáo viên', joined_at: 'Ngày vào lớp', title: 'Bài giao', class_name: 'Lớp', learner_name: 'Học viên',
  learners: 'Học viên', status: 'Trạng thái', submitted: 'Đã nộp', total: 'Tổng', on_time: 'Đúng hạn',
  late: 'Trễ', missed: 'Bỏ lỡ', unfinished: 'Chưa nộp', overdue: 'Quá hạn', next_title: 'Bài đầu tiên',
  week: 'Tuần bắt đầu', day: 'Ngày đến hạn', oldest_due: 'Hạn sớm nhất', active_members: 'Sĩ số',
  due_at: 'Hạn nộp', started_at: 'Bắt đầu', submitted_at: 'Đã nộp lúc', assigned_at: 'Giao lúc',
  score: 'Điểm /180', average_score: 'Điểm TB /180', language: 'Ngôn ngữ và đọc /120', listening: 'Nghe /60',
  attempts: 'Lượt thi', passed: 'Đạt', provisional: 'Dự kiến', level: 'Cấp', comment: 'Nhận xét',
  commented_at: 'Nhận xét lúc', is_late: 'Trễ hạn', item: 'Nội dung', kind: 'Loại bài', reminded: 'Đã nhắc',
  full_name: 'Họ tên', specialty: 'Chuyên môn', region: 'Khu vực', experience: 'Kinh nghiệm',
  contact_channel: 'Liên hệ', certificate: 'Chứng chỉ', decision_reason: 'Lý do', decided_at: 'Xét đơn lúc',
  classes: 'Lớp đang mở', assignments: 'Bài sẽ đóng', rate: 'Tỷ lệ nộp',
}

export const reportTitles = {
  ...teacherReports, ...learnerReports, applicationHistory: 'Lịch sử đơn', applicationRecord: 'Chi tiết đơn',
  publicProfile: 'Thông tin hiển thị công khai', suspensionImpact: 'Phạm vi tạm ngưng',
  archiveImpact: 'Bài sẽ đóng khi lưu trữ', memberResults: 'Kết quả trong lớp', classSummary: 'Tiến độ của tôi',
  compareClasses: 'So sánh các lớp', reminderAudience: 'Học viên chưa nộp trong 24 giờ cuối',
  grammarChecklist: 'Tiến độ ngữ pháp', submissionReceipt: 'Phiếu bài làm',
}

export const reportKeys = {
  applicationHistory: 'status submitted_at specialty',
  applicationRecord: 'status specialty region experience certificate contact_channel decision_reason submitted_at decided_at',
  publicProfile: 'full_name specialty region experience certificate contact_channel',
  suspensionImpact: 'classes learners assignments unfinished',
  archiveImpact: 'title due_at unfinished',
  memberResults: 'title status due_at submitted_at is_late score comment',
  classSummary: 'teacher joined_at total submitted late missed unfinished rate',
  compareClasses: 'class_name active_members total submitted on_time rate',
  assignmentResults: 'title due_at total submitted late missed rate',
  followUp: 'learner_name overdue missed oldest_due',
  weeklyActivity: 'week submitted learners late',
  examBreakdown: 'title level attempts language listening passed provisional',
  commentLog: 'learner_name title comment commented_at',
  contentWarnings: 'title item kind',
  reminderAudience: 'learner_name due_at reminded',
  deadlineCalendar: 'day unfinished overdue next_title',
  myFeedback: 'class_name title comment commented_at',
  myExamResults: 'class_name title level language listening total passed provisional',
  grammarChecklist: 'item passed',
  submissionReceipt: 'class_name title status assigned_at due_at started_at submitted_at is_late comment commented_at',
  memberOverview: 'learner_name total submitted late missed average_score rate',
}

const reportHeadings = {
  applicationHistory: { submitted_at: 'Ngày nộp đơn' },
  compareClasses: { total: 'Lượt giao' },
  assignmentResults: { total: 'Lượt giao' },
}

export function reportColumns(report) {
  return reportKeys[report].split(' ').map((key) => ({
    key, label: reportHeadings[report]?.[key] ?? headings[key],
    numeric: ['total','submitted','missed','late','active_members','overdue','score','average_score',
      'unfinished','on_time','attempts','rate','language','listening'].includes(key),
  }))
}

export function reportValue(key, row) {
  const value = row[key]
  if (key === 'rate') return row.total ? Math.round(100 * row.submitted / row.total) + '%' : '—'
  if (value == null) return '—'
  if (key === 'status') return submissionStatusLabels[value] ?? applicationStatus[value] ?? value
  if (key === 'kind') return liveAssignmentTypes[value] ?? value
  if (key.endsWith('_at') || key === 'oldest_due') return formatDeadline(value)
  if (key === 'week' || key === 'day') return value.split('-').reverse().join('/')
  if (typeof value === 'boolean') return value ? 'Có' : 'Không'
  return value
}

export function useActivity(report, firstId, secondId) {
  const [result, setResult] = useState(null)
  const [revision, setRevision] = useState(0)
  const key = [report, firstId, secondId, revision].join(':')
  useEffect(() => {
    const controller = new AbortController()
    const ids = [firstId, secondId].filter((id) => id != null)
    api[report](...ids, controller.signal)
      .then(({ items }) => { if (!controller.signal.aborted) setResult({ key, items }) })
      .catch((error) => { if (!controller.signal.aborted) setResult({ key, error }) })
    return () => controller.abort()
  }, [report, firstId, secondId, key])
  return { ...(result?.key === key ? result : { loading: true }), refresh: () => setRevision((n) => n + 1) }
}

export function useClassChange() {
  const running = useRef(false)
  const [state, setState] = useState({})
  async function change(action, ids, body, after) {
    if (running.current) return
    running.current = true
    setState({ busy: true })
    try {
      const { affected } = await api[action](...ids, body)
      setState({ affected })
      after?.(affected, body)
    } catch (error) {
      setState({ error })
    } finally {
      running.current = false
    }
  }
  function submit(action, ids, after) {
    return (event) => {
      event.preventDefault()
      const fields = new FormData(event.currentTarget)
      const selected = fields.getAll('selected')
      const input = action === 'extendDeadlines'
        ? { assignment_ids: selected, due_at: vietnamLocalToIso(fields.get('deadline')) }
        : { learner_ids: selected, comment: String(fields.get('comment') ?? '').trim() }
      if (selected.length < 1 || selected.length > 50) {
        setState({ error: new Error('Chọn từ 1 đến 50 dòng.') })
        return
      }
      if (input.comment === '' || input.due_at === '') {
        setState({ error: new Error('Kiểm tra nội dung đã nhập.') })
        return
      }
      return change(action, ids, input, after)
    }
  }
  function saveVisibility(event, after) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    return change('updateVisibility', [], {
      is_experience_public: fields.has('experience'), is_certificate_public: fields.has('certificate'),
      is_contact_public: fields.has('contact'),
    }, after)
  }
  return { ...state, change, submit, saveVisibility, clear: () => setState({}) }
}
