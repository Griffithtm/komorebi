import { useState } from 'react'
import { AsyncState, Badge, Button, Dialog, Select, TextField } from '../../../shared/ui/index.js'
import { downloadGradebook, learnerGradeName, useGradebook } from '../model/useGradebook.js'
import { submissionStatusLabels, useAssignmentList } from '../model/useLiveAssignments.js'
import { useLiveClassrooms } from '../model/useLiveClassrooms.js'
import { GroupAction } from '../components/ClassActions.jsx'
import { ClassTable } from '../components/ClassTable.jsx'
import { ClassMetrics } from '../components/ClassMetrics.jsx'
import { ClassIcon } from '../components/ClassIcon.jsx'
import ui from './Gradebook.module.css'
import styles from './ClassesFlowPage.module.css'

const columns = [
  { key: 'name', label: 'Học viên' }, { key: 'status', label: 'Trạng thái' },
  { key: 'score', label: 'Điểm thi thử', numeric: true },
  { key: 'streak', label: 'Chuỗi ngày học', numeric: true },
  { key: 'n5', label: 'Đã thuộc N5', numeric: true },
  { key: 'n4', label: 'Đã thuộc N4', numeric: true },
  { key: 'detail', label: 'Chi tiết' },
]
const formatScore = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 })

function RequestState({ state, retry, href }) {
  if (state.loading) return <AsyncState state="loading" />
  if (state.error?.status === 401) return <AsyncState state="forbidden" title="Vui lòng đăng nhập"
    action={<a className={styles.link} href={href('account', 'login', 'guest')}>Đăng nhập</a>} />
  if (state.error?.status === 403) return <AsyncState state="forbidden" description={state.error.message} />
  return <AsyncState state="error" description={state.error?.message} action={<Button onClick={retry}>Thử lại</Button>} />
}

function percent(value) {
  return value == null ? '—' : value + '%'
}

function AssignmentGradebook({ assignment, href, editable }) {
  const model = useGradebook(assignment.class_id, assignment.id)
  const [filter, setFilter] = useState('')
  const [search, setSearch] = useState('')
  const [groupNotice, setGroupNotice] = useState('')
  const [learnerId, setLearnerId] = useState('')
  if (!model.data) return <RequestState state={model} retry={model.retry} href={href} />
  if (!model.data.items.length) return <AsyncState state="empty" title="Bài giao chưa có học viên" />
  const query = search.trim().toLocaleLowerCase('vi')
  const visible = model.data.items.filter((row) => {
    const matches = !filter || (filter === 'LATE' ? row.is_late : row.submission_status === filter)
    return matches && row.learner_name.toLocaleLowerCase('vi').includes(query)
  })
  const showScores = ['EXAM', 'GENERATED_EXAM'].includes(assignment.type)
  const submitted = model.data.items.filter((row) => row.submission_status === 'SUBMITTED')
  const scores = submitted.map((row) => row.exam_score).filter(Number.isFinite)
  const average = scores.length ? formatScore.format(scores.reduce((total, score) => total + score, 0) / scores.length) : '—'
  const total = model.data.items.length
  const late = submitted.filter((row) => row.is_late).length
  const missing = model.data.items.filter((row) => row.submission_status === 'MISSED').length
  const closed = assignment.status === 'CLOSED'
  const learner = model.data.items.find((row) => row.learner_id === learnerId)
  const tones = { SUBMITTED: 'success', IN_PROGRESS: 'warning', MISSED: 'danger' }
  const rows = visible.map((row) => ({
    id: row.learner_id,
    name: <span className={ui.name}><span aria-hidden="true">{row.learner_name?.trim().charAt(0)}</span>{learnerGradeName(row)}</span>,
    status: <div className={ui.badges}>
      <Badge tone={tones[row.submission_status]}>{submissionStatusLabels[row.submission_status]}</Badge>
      {row.is_late && <Badge tone="warning">Nộp trễ</Badge>}
    </div>,
    score: row.exam_score == null ? '—' : row.exam_score + '/180',
    streak: row.progress ? row.progress.current_streak : '—',
    n5: percent(row.progress?.n5_percent), n4: percent(row.progress?.n4_percent),
    detail: <Button variant="text" onClick={() => setLearnerId(row.learner_id)}
      aria-label={'Nhận xét cho ' + learnerGradeName(row)}>
      <ClassIcon name={row.feedback.comment ? 'check' : 'edit'} size={16} />
      {row.feedback.comment ? 'Đã nhận xét' : 'Nhận xét'}
    </Button>,
  }))
  return <>
    <ClassMetrics label="Theo dõi kết quả" metrics={[
      { icon: 'check', title: 'Lượt đã nộp', value: submitted.length + ' / ' + total, tone: 'success' },
      { icon: 'chart', title: 'Tỷ lệ nộp', value: Math.round(submitted.length * 100 / total) + '%' },
      closed ? { icon: 'clock', title: 'Bỏ lỡ', value: missing, tone: missing ? 'warning' : undefined }
        : { icon: 'clock', title: 'Chưa nộp', value: total - submitted.length - missing },
      showScores ? { icon: 'award', title: 'Điểm trung bình', value: average, note: scores.length + ' lượt có điểm' }
        : { icon: 'calendar', title: 'Nộp trễ', value: late, tone: late ? 'warning' : undefined },
    ]} />
    <section className={styles.card + ' ' + ui.results}>
      <div className={styles.subhead}>
        <div className={ui.heading}>
          <h2>{model.data.title}</h2>
          <Badge tone={closed ? 'neutral' : 'success'}>{closed ? 'Đã đóng' : 'Đang mở'}</Badge>
          {showScores && <Badge tone={late ? 'warning' : 'neutral'}>Nộp trễ {late}</Badge>}
        </div>
        <p className={styles.muted} role="status">{rows.length} / {total} học viên</p>
      </div>
      <div className={ui.tools}>
        <TextField type="search" label="Tìm học viên" placeholder="Tên học viên" value={search}
          onChange={(event) => setSearch(event.target.value)} />
        <Select label="Lọc trạng thái" value={filter} onChange={(event) => setFilter(event.target.value)}>
          <option value="">Tất cả</option>
          {Object.entries(submissionStatusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          <option value="LATE">Nộp trễ</option>
        </Select>
        {editable && <GroupAction assignment={assignment} entries={model.data.items} refresh={(count) => {
          setGroupNotice('Đã lưu nhận xét cho ' + count + ' học viên.')
          model.retry()
        }} />}
        <Button variant="secondary" disabled={model.feedback.busy} onClick={() => downloadGradebook(model.data)}
          title="Xuất kết quả của tất cả học viên trong bài giao">
          <ClassIcon name="download" size={16} />Xuất CSV
        </Button>
      </div>
      {rows.length ? <ClassTable hideCaption caption={'Kết quả ' + model.data.title} columns={columns.filter(({ key }) => showScores || key !== 'score')} rows={rows} />
        : <AsyncState state="empty" title={query ? 'Không tìm thấy học viên phù hợp' : 'Không có bài làm ở trạng thái này'}
          action={<Button variant="secondary" onClick={() => { setFilter(''); setSearch('') }}>Xem tất cả</Button>} />}
      {groupNotice && <p className={styles.status} role="status">{groupNotice}</p>}
      {model.feedback.message && <p className={styles.status} role="status">{model.feedback.message}</p>}
      {learner && <Dialog title={'Nhận xét · ' + learnerGradeName(learner)} open onClose={() => setLearnerId('')}>
        <p>{assignment.title} · {submissionStatusLabels[learner.submission_status]}</p>
        <form className={styles.feedbackForm} key={learner.learner_id} onSubmit={async (event) => {
          if (await model.save(event, learner.learner_id)) setLearnerId('')
        }}>
          <div className={styles.longField}>
            <label htmlFor="grade-comment">Nhận xét cho học viên</label>
            <textarea id="grade-comment" name="comment" rows={4} maxLength={1000}
              defaultValue={learner.feedback.comment ?? ''} />
          </div>
          {model.feedback.error && <p className={styles.error} role="alert">{model.feedback.error.message}</p>}
          <div className={styles.actions}>
            <Button type="submit" disabled={model.feedback.busy}>Lưu nhận xét</Button>
            <Button variant="text" disabled={model.feedback.busy} onClick={() => setLearnerId('')}>Đóng</Button>
          </div>
        </form>
      </Dialog>}
    </section>
  </>
}

export function LiveGradebookPage({ href }) {
  const query = new URLSearchParams(window.location.search)
  const classrooms = useLiveClassrooms('teacher', query.get('class') ?? '')
  const assignments = useAssignmentList('teacher')
  const [selectedId, select] = useState(query.get('assignment') ?? '')
  if (classrooms.state.loading || classrooms.state.error)
    return <RequestState state={classrooms.state} retry={classrooms.reload} href={href} />
  if (!classrooms.active) return <AsyncState state="empty" title="Bạn chưa tạo lớp nào"
    action={<a className={styles.link} href={href('classes', 'roster')}>Tạo lớp</a>} />

  const options = assignments.items.filter((item) => item.class_id === classrooms.active.id)
  const active = options.find((item) => item.id === selectedId) ?? options[0]
  return <>
    <div className={ui.filters}>
      <Select label="Chọn lớp" value={classrooms.active.id} onChange={(event) => classrooms.select(event.target.value)}>
        {classrooms.items.map((room) => <option key={room.id} value={room.id}>{room.name}</option>)}
      </Select>
      {active && <Select label="Chọn bài giao" value={active.id} onChange={(event) => select(event.target.value)}>
        {options.map((assignment) => <option key={assignment.id} value={assignment.id}>{assignment.title}</option>)}
      </Select>}
    </div>
    {assignments.loading || assignments.error ? <RequestState state={assignments} retry={assignments.retry} href={href} />
      : active ? <AssignmentGradebook editable={classrooms.active.status === 'ACTIVE'} key={active.id} assignment={active} href={href} />
        : <section className={styles.card}><AsyncState state="empty" title="Lớp chưa có bài giao"
          action={classrooms.active.status === 'ACTIVE' && <a className={styles.link} href={href('classes', 'assignments') + '?class=' + classrooms.active.id}>Giao bài</a>} /></section>}
  </>
}
