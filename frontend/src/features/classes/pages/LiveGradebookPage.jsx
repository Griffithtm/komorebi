import { useState } from 'react'
import { AsyncState, Badge, Button, Select, Table } from '../../../shared/ui/index.js'
import { downloadGradebook, learnerGradeName, useGradebook } from '../model/useGradebook.js'
import { submissionStatusLabels, useAssignmentList } from '../model/useLiveAssignments.js'
import { useLiveClassrooms } from '../model/useLiveClassrooms.js'
import styles from './ClassesFlowPage.module.css'

const columns = [
  { key: 'name', label: 'Học viên' }, { key: 'status', label: 'Trạng thái' },
  { key: 'score', label: 'Điểm thi thử', numeric: true },
  { key: 'streak', label: 'Chuỗi ngày học', numeric: true },
  { key: 'n5', label: 'Đã thuộc N5', numeric: true },
  { key: 'n4', label: 'Đã thuộc N4', numeric: true },
]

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

function AssignmentGradebook({ assignment, href }) {
  const model = useGradebook(assignment.class_id, assignment.id)
  const [filter, setFilter] = useState('')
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
  }))
  return <section className={styles.panel}>
    <Select label="Lọc trạng thái" value={filter} onChange={(event) => setFilter(event.target.value)}>
      <option value="">Tất cả</option>
      {Object.entries(submissionStatusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      <option value="LATE">Nộp trễ</option>
    </Select>
    {rows.length ? <Table caption={'Kết quả ' + model.data.title} columns={columns} rows={rows} />
      : <AsyncState state="empty" title="Không có bài làm ở trạng thái này" />}
    <div className={styles.actions}>
      <Button variant="secondary" disabled={model.feedback.busy} onClick={() => downloadGradebook(model.data)}>Xuất CSV</Button>
    </div>
    {model.feedback.message && <p className={styles.status} role="status">{model.feedback.message}</p>}
    {model.feedback.error && <p className={styles.error} role="alert">{model.feedback.error.message}</p>}
    {visible.length > 0 && <details>
      <summary className={styles.summary}>Nhận xét học viên</summary>
      {visible.map((row) => <form className={styles.form} key={row.learner_id}
        onSubmit={(event) => model.save(event, row.learner_id)}>
        <div className={styles.longField}>
          <label htmlFor={'grade-comment-' + row.learner_id}>Nhận xét cho {learnerGradeName(row)}</label>
          <textarea id={'grade-comment-' + row.learner_id} name="comment" rows={2} maxLength={1000}
            defaultValue={row.feedback.comment ?? ''} />
        </div>
        <Button variant="secondary" type="submit" disabled={model.feedback.busy}>Lưu nhận xét</Button>
      </form>)}
    </details>}
  </section>
}

function ClassGradebooks({ assignments, href }) {
  const [selectedId, select] = useState('')
  const active = assignments.find((item) => item.id === selectedId) ?? assignments[0]
  if (!active) return <AsyncState state="empty" title="Lớp chưa có bài giao" />
  return <>
    <section className={styles.panel}>
      <Select label="Chọn bài giao" value={active.id} onChange={(event) => select(event.target.value)}>
        {assignments.map((assignment) => <option key={assignment.id} value={assignment.id}>{assignment.title}</option>)}
      </Select>
    </section>
    <AssignmentGradebook key={active.id} assignment={active} href={href} />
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
    <section className={styles.panel}>
      <Select label="Chọn lớp" value={classrooms.active.id} onChange={(event) => classrooms.select(event.target.value)}>
        {classrooms.items.map((room) => <option key={room.id} value={room.id}>{room.name}</option>)}
      </Select>
    </section>
    {assignments.loading || assignments.error ? <RequestState state={assignments} retry={assignments.retry} href={href} />
      : <ClassGradebooks key={classrooms.active.id} href={href}
        assignments={assignments.items.filter((item) => item.class_id === classrooms.active.id)} />}
  </>
}
