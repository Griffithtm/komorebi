import { useState } from 'react'
import { AsyncState, Badge, Button, Dialog, Select, Table } from '../../../shared/ui/index.js'
import { downloadGradebook, learnerGradeName, useGradebook } from '../model/useGradebook.js'
import { submissionStatusLabels, useAssignmentList } from '../model/useLiveAssignments.js'
import { useLiveClassrooms } from '../model/useLiveClassrooms.js'
import { GroupAction } from '../components/ClassActions.jsx'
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
  const [groupNotice, setGroupNotice] = useState('')
  const [learnerId, setLearnerId] = useState('')
  if (!model.data) return <RequestState state={model} retry={model.retry} href={href} />
  if (!model.data.items.length) return <AsyncState state="empty" title="Bài giao chưa có học viên" />
  const visible = model.data.items.filter((row) => filter === '' ||
    (filter === 'LATE' ? row.is_late : row.submission_status === filter))
  const rows = visible.map((row) => ({
    id: row.learner_id, name: learnerGradeName(row),
    status: <div className={styles.actions}>{submissionStatusLabels[row.submission_status]}{row.is_late && <Badge>Nộp trễ</Badge>}</div>,
    score: row.exam_score == null ? '—' : row.exam_score + '/180',
    streak: row.progress ? row.progress.current_streak : '—',
    n5: percent(row.progress?.n5_percent), n4: percent(row.progress?.n4_percent),
    detail: <Button variant="text" onClick={() => setLearnerId(row.learner_id)}
      aria-label={'Nhận xét cho ' + learnerGradeName(row)}>Nhận xét</Button>,
  }))
  const learner = model.data.items.find((row) => row.learner_id === learnerId)
  const submitted = model.data.items.filter((row) => row.submission_status === 'SUBMITTED')
  const scores = submitted.map((row) => row.exam_score).filter(Number.isFinite)
  const average = scores.length ? formatScore.format(scores.reduce((total, score) => total + score, 0) / scores.length) : 'Chưa có điểm'
  return <section className={styles.card}>
    <h2>Theo dõi kết quả</h2>
    <dl className={styles.metrics}>
      <div><dt>Điểm trung bình</dt><dd>{average}</dd></div>
      <div><dt>Lượt đã nộp</dt><dd>{submitted.length} / {model.data.items.length}</dd></div>
      <div><dt>Nộp trễ</dt><dd>{submitted.filter((row) => row.is_late).length}</dd></div>
    </dl>
    <p className={styles.muted}>Điểm trung bình tính từ {scores.length} lượt có điểm của bài giao này.</p>
    <div className={styles.titleRow}>
      <Select label="Lọc trạng thái" value={filter} onChange={(event) => setFilter(event.target.value)}>
        <option value="">Tất cả</option>
        {Object.entries(submissionStatusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        <option value="LATE">Nộp trễ</option>
      </Select>
      {editable && <GroupAction assignment={assignment} entries={model.data.items} refresh={(count) => {
        setGroupNotice('Đã lưu nhận xét cho ' + count + ' học viên.')
        model.retry()
      }} />}
      <Button variant="secondary" disabled={model.feedback.busy} onClick={() => downloadGradebook(model.data)}>Xuất CSV</Button>
    </div>
    {rows.length ? <Table caption={'Kết quả ' + model.data.title} columns={columns} rows={rows} />
      : <AsyncState state="empty" title="Không có bài làm ở trạng thái này" />}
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
}

function ClassGradebooks({ assignments, href, editable }) {
  const [selectedId, select] = useState('')
  const active = assignments.find((item) => item.id === selectedId) ?? assignments[0]
  if (!active) return <AsyncState state="empty" title="Lớp chưa có bài giao" />
  return <>
    <div className={styles.filters}>
      <Select label="Chọn bài giao" value={active.id} onChange={(event) => select(event.target.value)}>
        {assignments.map((assignment) => <option key={assignment.id} value={assignment.id}>{assignment.title}</option>)}
      </Select>
    </div>
    <AssignmentGradebook editable={editable} key={active.id} assignment={active} href={href} />
  </>
}

export function LiveGradebookPage({ href }) {
  const classrooms = useLiveClassrooms('teacher')
  const assignments = useAssignmentList('teacher')
  if (classrooms.state.loading || classrooms.state.error)
    return <RequestState state={classrooms.state} retry={classrooms.reload} href={href} />
  if (!classrooms.active) return <AsyncState state="empty" title="Bạn chưa tạo lớp nào"
    action={<a className={styles.link} href={href('classes', 'roster')}>Tạo lớp</a>} />

  return <>
    <div className={styles.filters}>
      <Select label="Chọn lớp" value={classrooms.active.id} onChange={(event) => classrooms.select(event.target.value)}>
        {classrooms.items.map((room) => <option key={room.id} value={room.id}>{room.name}</option>)}
      </Select>
    </div>
    {assignments.loading || assignments.error ? <RequestState state={assignments} retry={assignments.retry} href={href} />
      : <ClassGradebooks editable={classrooms.active.status === 'ACTIVE'} key={classrooms.active.id} href={href}
        assignments={assignments.items.filter((item) => item.class_id === classrooms.active.id)} />}
  </>
}
