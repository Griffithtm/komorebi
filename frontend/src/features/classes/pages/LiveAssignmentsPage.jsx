import { useState } from 'react'
import { AsyncState, Badge, Button, Select, TextField } from '../../../shared/ui/index.js'
import { useExamStart } from '../../exams/index.js'
import { formatDeadline, toVietnamInput } from '../model/classView.js'
import {
  liveAssignmentTypes, submissionStatusLabels, useAssignmentContent, useAssignmentList, useAssignmentMutations,
} from '../model/useLiveAssignments.js'
import { useLiveClassrooms } from '../model/useLiveClassrooms.js'
import { ReportPicker, ToggleReport } from '../components/ClassReport.jsx'
import { learnerReports } from '../model/useClassActivity.js'
import { GroupAction, ReminderButton } from '../components/ClassActions.jsx'
import styles from './ClassesFlowPage.module.css'

function LoadingOrError({ state, retry, href }) {
  if (state.loading) return <AsyncState state="loading" />
  if (state.error?.status === 401) return <AsyncState state="forbidden" title="Vui lòng đăng nhập"
    action={<a className={styles.link} href={href('account', 'login', 'guest')}>Đăng nhập</a>} />
  if (state.error?.status === 403) return <AsyncState state="forbidden" description={state.error.message} />
  return <AsyncState state="error" description={state.error?.message} action={<Button onClick={retry}>Thử lại</Button>} />
}

function AssignmentContentPicker({ model }) {
  const generated = model.type === 'GENERATED_EXAM'
  return <>
    <form className={styles.filters} onSubmit={model.search}>
      <Select label="Loại bài giao" value={model.type} onChange={model.changeType}>
        {Object.entries(liveAssignmentTypes).map(([type, label]) => <option key={type} value={type}>{label}</option>)}
      </Select>
      {!generated && <>
        <TextField type="search" key={model.type} name="search" label="Tìm nội dung giao" maxLength={100} />
        <Button type="submit" variant="secondary">Tìm nội dung</Button>
      </>}
    </form>
    {!generated && model.loading && <AsyncState state="loading" title="Đang tải nội dung…" />}
    {!generated && model.error && <AsyncState state="error" description={model.error.message} action={<Button onClick={model.retry}>Thử lại</Button>} />}
    {!generated && !model.loading && !model.error && model.items.length === 0 && <AsyncState state="empty" title="Không tìm thấy nội dung để giao" />}
    {!generated && model.items.length > 0 && <fieldset className={styles.publicFields}>
      <legend>{model.type === 'EXAM' ? 'Chọn một đề đã công bố' : 'Chọn các mục trong bộ'}</legend>
      <div className={styles.choiceList} tabIndex={0} role="region" aria-label="Danh sách mục có thể giao">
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

function GeneratedExamFields() {
  return <fieldset className={styles.publicFields}>
    <legend>Cấu hình đề sinh riêng cho lớp</legend>
    <Select label="Cấp JLPT" name="level" defaultValue="N5">
      <option value="N5">N5</option><option value="N4">N4</option>
    </Select>
    <div className={styles.filters}>
      <TextField name="vocabulary_count" label="Số câu Từ vựng và chữ" type="number" defaultValue={5}
        min={5} max={32767} required />
      <TextField name="grammar_reading_count" label="Số câu Ngữ pháp và đọc hiểu" type="number" defaultValue={5}
        min={5} max={32767} required />
      <TextField name="listening_count" label="Số câu Nghe" type="number" defaultValue={5} min={5}
        max={32767} required />
    </div>
    <p>Cả lớp làm cùng một đề. Thời lượng lấy từ đề rút gọn đã công bố của cấp đã chọn.</p>
  </fieldset>
}

function AssignmentDetails({ assignment, grammarLink }) {
  return <>
    <h3>{assignment.title}</h3>
    <p>{liveAssignmentTypes[assignment.type] ?? 'Đề tự sinh'} · {assignment.class_name}</p>
    <p>Hạn nộp <time dateTime={assignment.due_at}>{formatDeadline(assignment.due_at)}</time></p>
    {assignment.exam_title && assignment.exam_title !== assignment.title && <p>{assignment.exam_title}</p>}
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
  const [batchNotice, setBatchNotice] = useState('')
  const content = useAssignmentContent()
  const actions = useAssignmentMutations(data.upsert)
  const [confirmId, setConfirmId] = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const header = <header className={styles.titleRow}>
    <h1>Bài giao của lớp</h1>
    {active?.status === 'ACTIVE' && !data.loading && !data.error && <Button onClick={() => setShowCreate(true)}>Tạo bài giao</Button>}
  </header>
  if (classState.loading || classState.error) return <>{header}<LoadingOrError state={classState} retry={reload} href={href} /></>
  if (data.loading || data.error) return <>{header}<LoadingOrError state={data} retry={data.retry} href={href} /></>
  if (!active) return <>{header}<AsyncState state="empty" title="Bạn chưa tạo lớp nào"
    action={<a className={styles.link} href={href('classes', 'roster')}>Tạo lớp</a>} /></>
  const visible = data.items.filter(({ class_id }) => class_id === active.id)

  if (showCreate && active.status === 'ACTIVE') return <>
    <header className={styles.titleRow}>
      <div className={styles.header}><h1>Một bài giao cho cả lớp</h1><p>{active.name}</p></div>
      <Button variant="secondary" disabled={actions.feedback.busy} onClick={() => setShowCreate(false)}>Về bài đã giao</Button>
    </header>
    <section className={styles.card} aria-label="Tạo bài giao">
      <AssignmentContentPicker model={content} />
      <form className={styles.form} onSubmit={(event) => actions.create(event, active.id, content.type, content.selected, () => {
        content.clear()
        setShowCreate(false)
      })}>
        <TextField name="title" label="Tên bài giao" maxLength={200} required />
        <TextField name="deadline" type="datetime-local" label="Hạn nộp (giờ Việt Nam)" required />
        {content.type === 'GENERATED_EXAM' && <GeneratedExamFields />}
        {actions.feedback.error && <p className={styles.error} role="alert">{actions.feedback.error}</p>}
        <Button type="submit" disabled={actions.feedback.busy || (content.type !== 'GENERATED_EXAM' && content.selected.length === 0)}>
          Giao bài
        </Button>
      </form>
    </section>
  </>

  return <>
    {header}
    <section className={styles.filters}>
      <Select label="Chọn lớp" value={active.id} disabled={actions.feedback.busy} onChange={(event) => {
        select(event.target.value)
        setBatchNotice('')
        setConfirmId('')
      }}>
        {classrooms.map((classroom) => <option key={classroom.id} value={classroom.id}>{classroom.name}</option>)}
      </Select>
      {batchNotice && <p className={styles.status} role="status">{batchNotice}</p>}
      {actions.feedback.message && <p className={styles.status} role="status">{actions.feedback.message}</p>}
      {actions.feedback.error && <p className={styles.error} role="alert">{actions.feedback.error}</p>}
    </section>
    <section className={styles.stack}>
      <div className={styles.titleRow}>
        <h2>Bài đã giao</h2>
        {active.status === 'ACTIVE' && <GroupAction key={active.id} classroom={active} assignments={visible} refresh={(count) => {
          setBatchNotice('Đã gia hạn ' + count + ' bài giao.')
          data.retry()
        }} />}
      </div>
      {!visible.length && <AsyncState state="empty" title="Lớp chưa có bài giao" />}
      {visible.map((assignment) => <article className={styles.card} key={assignment.id}>
        <AssignmentDetails assignment={assignment} />
        <Badge>{assignment.status === 'OPEN' ? 'Đang mở' : 'Đã đóng'}</Badge>
        {assignment.status === 'OPEN' && <p>Chưa nộp {assignment.pending_count}</p>}
        {active.status === 'ACTIVE' && assignment.status === 'OPEN' && <>
          <form className={styles.form} key={assignment.due_at} onSubmit={(event) => actions.edit(event, assignment)}>
            <TextField name="deadline" type="datetime-local" label="Hạn nộp mới (giờ Việt Nam)"
              defaultValue={toVietnamInput(assignment.due_at)} required />
            <Button type="submit" variant="secondary" disabled={actions.feedback.busy}>Lưu hạn nộp</Button>
          </form>
          <ReminderButton assignment={assignment} />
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
  const header = <header className={styles.header}><h1>Bài được giao</h1></header>
  if (data.loading || data.error) return <>{header}<LoadingOrError state={data} retry={data.retry} href={href} /></>
  if (!data.items.length) return <>{header}<AsyncState state="empty" title="Bạn chưa có bài được giao"
    action={<a className={styles.link} href={href('classes', 'roster')}>Lớp của tôi</a>} /></>

  return <>
    {header}
    <ReportPicker title="Theo dõi bài của tôi" choices={learnerReports} />
    {exam.error && <p className={styles.error} role="alert">{exam.error.message}</p>}
    <section className={styles.browseGrid} aria-label="Danh sách bài được giao">
      {data.items.map((assignment) => <article className={styles.card} key={assignment.id}>
        <AssignmentDetails assignment={assignment} grammarLink={
          assignment.type === 'GRAMMAR_SET' && assignment.status === 'OPEN' && assignment.submission_status !== 'SUBMITTED'
            ? href('practice', 'grammar') : null} />
        <div className={styles.actions}>
          <Badge>{submissionStatusLabels[assignment.submission_status]}</Badge>
          {assignment.is_late && <Badge>Trễ</Badge>}
          {assignment.status === 'CLOSED' && <Badge>Bài đã đóng</Badge>}
        </div>
        <ToggleReport report="submissionReceipt" firstId={assignment.id} />
        {assignment.type === 'GRAMMAR_SET' && <ToggleReport report="grammarChecklist" firstId={assignment.id} />}
        {assignment.submitted_at && <p>Đã nộp {formatDeadline(assignment.submitted_at)}</p>}
        {typeof assignment.exam_score === 'number' && <p>Điểm thi thử {assignment.exam_score}/180</p>}
        {['KANA_SET', 'KANJI_SET'].includes(assignment.type) && assignment.status === 'OPEN' &&
          assignment.submission_status !== 'SUBMITTED' && <>
          <p className={styles.muted}>Bạn có thể luyện thử. Kết quả luyện viết chưa được lưu vào bảng điểm lớp.</p>
          <a className={styles.secondaryLink} href={href('practice', 'writing')}>Mở trang luyện viết</a>
        </>}
        {['EXAM', 'GENERATED_EXAM'].includes(assignment.type) && assignment.exam_id && assignment.status === 'OPEN' && assignment.submission_status !== 'SUBMITTED' &&
          <Button disabled={exam.busy} onClick={() => exam.start(assignment.exam_id, 'MOCK')}>Mở đề thi thử</Button>}
      </article>)}
    </section>
  </>
}

export function LiveAssignmentsPage({ role, href }) {
  return role === 'teacher' ? <TeacherAssignmentsPage href={href} /> : <LearnerAssignmentsPage href={href} />
}
