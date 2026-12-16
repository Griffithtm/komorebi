import { useState } from 'react'
import { AsyncState, Button, Badge, Select } from '../../../shared/ui/index.js'
import { reportColumns, reportTitles, reportValue, useActivity } from '../model/useClassActivity.js'
import { ClassTable } from './ClassTable.jsx'
import { ClassIcon } from './ClassIcon.jsx'
import styles from './ClassReport.module.css'

const empty = {
  followUp: 'Không có học viên đang học bị quá hạn hoặc bỏ lỡ bài.',
  archiveImpact: 'Lớp không có bài giao đang mở.',
  deadlineCalendar: 'Bạn đã hoàn thành các bài đang mở.',
  myFeedback: 'Bạn chưa nhận được nhận xét nào.',
  contentWarnings: 'Chưa có bài đang mở bị ảnh hưởng.',
  reminderAudience: 'Không có học viên cần nhắc trong 24 giờ cuối.',
  grammarChecklist: 'Chưa có điểm ngữ pháp đang công bố trong bài này.',
}

function reportCell(key, item) {
  const value = reportValue(key, item)
  if (key === 'rate' && item.total) return <span className={styles.rate}>
    <progress value={item.submitted} max={item.total} aria-label="Tỷ lệ nộp" />{value}
  </span>
  if (key === 'status') {
    const tone = { APPROVED: 'success', SUBMITTED: 'success', MISSED: 'danger', REJECTED: 'danger',
      PENDING: 'warning', IN_PROGRESS: 'warning', SUSPENDED: 'warning' }
    return <Badge tone={tone[item.status]}>{value}</Badge>
  }
  return value
}

export function ReportBody({ report, data, hideCaption = false }) {
  const [record, setRecord] = useState('')
  if (data.loading) return <AsyncState state="loading" title="Đang tải dữ liệu…" />
  if (data.error) {
    const denied = [401, 403].includes(data.error.status)
    return <AsyncState state={denied ? 'forbidden' : 'error'} description={data.error.message}
      action={denied ? <a href="/">Về trang chủ</a> : <Button variant="secondary" onClick={data.refresh}>Thử lại</Button>} />
  }
  if (!data.items.length) return <p className={styles.hint} role="status">{empty[report] ?? 'Chưa có dữ liệu để hiển thị.'}</p>
  const columns = reportColumns(report)
  if (['publicProfile', 'applicationRecord', 'suspensionImpact', 'classSummary', 'submissionReceipt'].includes(report)) {
    const row = data.items[0]
    return <dl className={styles.facts}>
      {columns.filter(({ key }) => report !== 'publicProfile' || row[key] != null).map(({ key, label }) =>
        <div key={key}><dt>{label}</dt><dd>{reportCell(key, row)}</dd></div>)}
    </dl>
  }
  const history = report === 'applicationHistory'
  if (history) columns.push({ key: 'detail', label: 'Hồ sơ' })
  const rows = data.items.map((item, index) => {
    const row = { id: item.application_id ?? index }
    for (const { key } of columns) row[key] = reportCell(key, item)
    if (history) row.detail = <Button variant="text" aria-pressed={record === item.application_id}
      onClick={() => setRecord(record === item.application_id ? '' : item.application_id)}>
      {record === item.application_id ? 'Thu gọn' : 'Xem đơn'}
    </Button>
    return row
  })
  return <>
    <div className={styles.table}><ClassTable caption={reportTitles[report]} hideCaption={hideCaption || report === 'compareClasses'} columns={columns} rows={rows} /></div>
    {history && record && <ClassReport report="applicationRecord" firstId={record} />}
  </>
}

export function ClassReport({ report, firstId, secondId, hideCaption }) {
  const data = useActivity(report, firstId, secondId)
  return <div className={styles.body}><ReportBody report={report} data={data} hideCaption={hideCaption} /></div>
}

export function ReportPicker({ title, choices, classId }) {
  const [report, select] = useState(Object.keys(choices)[0])
  return <section className={styles.picker} aria-label={title}>
    <Select label={title} value={report} onChange={(event) => select(event.target.value)}>
      {Object.entries(choices).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
    </Select>
    <ClassReport report={report} firstId={classId} hideCaption />
    {['memberOverview', 'assignmentResults'].includes(report) &&
      <p className={styles.hint}>Tỷ lệ nộp tính trên số bài đã cấp. Bài nộp trễ vẫn tính là đã nộp.</p>}
  </section>
}

export function ToggleReport({ report, firstId, secondId, className }) {
  const [open, setOpen] = useState(false)
  return <div className={[styles.toggle, className].filter(Boolean).join(' ')}>
    <Button variant="secondary" aria-expanded={open} onClick={() => setOpen(!open)}>
      <ClassIcon name={open ? 'close' : 'list'} size={16} />{open ? 'Thu gọn' : reportTitles[report]}
    </Button>
    {open && <ClassReport report={report} firstId={firstId} secondId={secondId} />}
  </div>
}
