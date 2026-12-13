import { useState } from 'react'
import { AsyncState, Badge, Button, Select, TextField } from '../../../shared/ui/index.js'
import { useExamStart } from '../../exams/index.js'
import { formatDeadline, toVietnamInput } from '../model/classView.js'
import {
  liveAssignmentTypes, submissionStatusLabels, useAssignmentContent, useAssignmentList, useAssignmentMutations,
} from '../model/useLiveAssignments.js'
import { useLiveClassrooms } from '../model/useLiveClassrooms.js'
import styles from './ClassesFlowPage.module.css'

function LoadingOrError({ state, retry, href }) {
  if (state.loading) return <AsyncState state="loading" />
  if (state.error?.status === 401) return <AsyncState state="forbidden" title="Vui lòng đăng nhập"
    action={<a className={styles.link} href={href('account', 'login', 'guest')}>Đăng nhập</a>} />
  if (state.error?.status === 403) return <AsyncState state="forbidden" description={state.error.message} />
  return <AsyncState state="error" description={state.error?.message} action={<Button onClick={retry}>Thử lại</Button>} />
}

function AssignmentContentPicker({ model }) {
  return <>
    <form className={styles.form} onSubmit={model.search}>
      <Select label="Loại bài giao" value={model.type} onChange={model.changeType}>
        {Object.entries(liveAssignmentTypes).map(([type, label]) => <option key={type} value={type}>{label}</option>)}
      </Select>
      <TextField key={model.type} name="search" label="Tìm nội dung giao" maxLength={100} />
      <Button type="submit" variant="secondary">Tìm nội dung</Button>
    </form>
    {model.loading && <AsyncState state="loading" title="Đang tải nội dung…" />}
    {model.error && <AsyncState state="error" description={model.error.message} action={<Button onClick={model.retry}>Thử lại</Button>} />}
    {!model.loading && !model.error && model.items.length === 0 && <AsyncState state="empty" title="Không tìm thấy nội dung để giao" />}
    {model.items.length > 0 && <fieldset className={styles.publicFields}>
      <legend>{model.type === 'EXAM' ? 'Chọn một đề đã công bố' : 'Chọn các mục trong bộ'}</legend>
      <div className={styles.choiceList}>
        {model.items.map((item) => {
          const selected = model.selected.some(({ id }) => id === item.id)
          return <label className={styles.consent} key={item.id}>
            <input name="content" type={model.type === 'EXAM' ? 'radio' : 'checkbox'} checked={selected}
              disabled={!selected && model.type !== 'EXAM' && model.selected.length >= 100} onChange={() => model.toggle(item)} />
            {item.title} · {item.level}
          </label>
        })}
      </div>
    </fieldset>}
    {model.selected.length > 0 && <div className={styles.actions}>
      <span>Đã chọn {model.selected.length} mục</span>
      {model.selected.map((item) => <Button variant="secondary" key={item.id} onClick={() => model.toggle(item)}
        aria-label={`Bỏ chọn ${item.title}`}>{item.title} ×</Button>)}
    </div>}
  </>
}

function AssignmentDetails({ assignment, grammarLink }) {
  return <>
    <h3>{assignment.title}</h3>
    <p>{liveAssignmentTypes[assignment.type] ?? 'Đề tự sinh'} · {assignment.class_name}</p>
    <p>Hạn nộp <time dateTime={assignment.due_at}>{formatDeadline(assignment.due_at)}</time></p>
    {assignment.exam_title && <p>{assignment.exam_title}</p>}
    {assignment.items.length > 0 && <details><summary className={styles.summary}>Nội dung bài giao</summary>
      <ul>{assignment.items.map((item) => <li key={item.id}>{grammarLink
        ? <a className={styles.link} href={grammarLink + '?' + new URLSearchParams({ item: item.id, level: item.level })}>{item.title}</a>
        : item.title} · {item.level}</li>)}</ul>
    </details>}
  </>
}

function TeacherAssignmentsPage({ href }) {
  const { items: classrooms, active, select, state: classState, reload } = useLiveClassrooms('teacher')
  const data = useAssignmentList('teacher')
  const content = useAssignmentContent()
  const actions = useAssignmentMutations(data.upsert)
  const [confirmId, setConfirmId] = useState('')
  if (classState.loading || classState.error) return <LoadingOrError state={classState} retry={reload} href={href} />
  if (data.loading || data.error) return <LoadingOrError state={data} retry={data.retry} href={href} />
  if (!active) return <AsyncState state="empty" title="Bạn chưa tạo lớp nào"
    action={<a className={styles.link} href={href('classes', 'roster')}>Tạo lớp</a>} />
  const visible = data.items.filter(({ class_id }) => class_id === active.id)

  return <>
    <section className={styles.panel}>
      <Select label="Chọn lớp" value={active.id} disabled={actions.feedback.busy} onChange={(event) => {
        select(event.target.value)
        setConfirmId('')
      }}>
        {classrooms.map((classroom) => <option key={classroom.id} value={classroom.id}>{classroom.name}</option>)}
      </Select>
      {actions.feedback.message && <p className={styles.status} role="status">{actions.feedback.message}</p>}
      {actions.feedback.error && <p className={styles.error} role="alert">{actions.feedback.error}</p>}
    </section>
    {active.status === 'ACTIVE' && <section className={styles.panel}>
      <h2>Giao bài cho {active.name}</h2>
      <AssignmentContentPicker model={content} />
      <form className={styles.form} onSubmit={(event) => actions.create(event, active.id, content.type, content.selected, content.clear)}>
        <TextField name="title" label="Tên bài giao" maxLength={200} required />
        <TextField name="deadline" type="datetime-local" label="Hạn nộp (giờ Việt Nam)" required />
        <Button type="submit" disabled={actions.feedback.busy || content.selected.length === 0}>Giao bài</Button>
      </form>
    </section>}
    <section className={styles.panel}>
      <h2>Bài đã giao</h2>
      {!visible.length && <AsyncState state="empty" title="Lớp chưa có bài giao" />}
      {visible.map((assignment) => <article className={styles.entry} key={assignment.id}>
        <AssignmentDetails assignment={assignment} />
        <Badge>{assignment.status === 'OPEN' ? 'Đang mở' : 'Đã đóng'}</Badge>
        {assignment.status === 'OPEN' && <p>Chưa nộp {assignment.pending_count}</p>}
        {active.status === 'ACTIVE' && assignment.status === 'OPEN' && <>
          <form className={styles.form} key={assignment.due_at} onSubmit={(event) => actions.edit(event, assignment)}>
            <TextField name="deadline" type="datetime-local" label="Hạn nộp mới (giờ Việt Nam)"
              defaultValue={toVietnamInput(assignment.due_at)} required />
            <Button type="submit" variant="secondary" disabled={actions.feedback.busy}>Lưu hạn nộp</Button>
          </form>
          {confirmId === assignment.id ? <div className={styles.actions}>
            <p>Bài chưa nộp sẽ được đánh dấu bỏ lỡ.</p>
            <Button variant="danger" disabled={actions.feedback.busy} onClick={() => actions.close(assignment, () => setConfirmId(''))}>Xác nhận đóng</Button>
            <Button variant="secondary" disabled={actions.feedback.busy} onClick={() => setConfirmId('')}>Hủy</Button>
          </div> : <Button variant="danger" disabled={actions.feedback.busy} onClick={() => setConfirmId(assignment.id)}>Đóng bài giao</Button>}
        </>}
      </article>)}
    </section>
  </>
}

function LearnerAssignmentsPage({ href }) {
  const data = useAssignmentList('learner')
  const exam = useExamStart(href)
  if (data.loading || data.error) return <LoadingOrError state={data} retry={data.retry} href={href} />
  if (!data.items.length) return <AsyncState state="empty" title="Bạn chưa có bài được giao"
    action={<a className={styles.link} href={href('classes', 'roster')}>Lớp của tôi</a>} />

  return <section className={styles.panel}>
    {exam.error && <p className={styles.error} role="alert">{exam.error.message}</p>}
    {data.items.map((assignment) => <article className={styles.entry} key={assignment.id}>
      <AssignmentDetails assignment={assignment} grammarLink={
        assignment.type === 'GRAMMAR_SET' && assignment.status === 'OPEN' && assignment.submission_status !== 'SUBMITTED'
          ? href('practice', 'grammar') : null} />
      <div className={styles.actions}>
        <Badge>{submissionStatusLabels[assignment.submission_status]}</Badge>
        {assignment.is_late && <Badge>Trễ</Badge>}
        {assignment.status === 'CLOSED' && <Badge>Bài đã đóng</Badge>}
      </div>
      {assignment.submitted_at && <p>Đã nộp {formatDeadline(assignment.submitted_at)}</p>}
      {typeof assignment.exam_score === 'number' && <p>Điểm thi thử {assignment.exam_score}/180</p>}
      {assignment.type === 'EXAM' && assignment.exam_id && assignment.status === 'OPEN' && assignment.submission_status !== 'SUBMITTED' &&
        <Button disabled={exam.busy} onClick={() => exam.start(assignment.exam_id, 'MOCK')}>Mở đề thi thử</Button>}
    </article>)}
  </section>
}

export function LiveAssignmentsPage({ role, href }) {
  return role === 'teacher' ? <TeacherAssignmentsPage href={href} /> : <LearnerAssignmentsPage href={href} />
}
