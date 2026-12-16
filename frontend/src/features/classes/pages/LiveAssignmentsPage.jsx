import { useId, useState } from 'react'
import { AsyncState, Badge, Button, Dialog, Select, TextField } from '../../../shared/ui/index.js'
import { useExamStart } from '../../exams/index.js'
import { formatDeadline, gradebookHref, toVietnamInput } from '../model/classView.js'
import {
  liveAssignmentTypes, submissionStatusLabels, useAssignmentContent, useAssignmentList, useAssignmentMutations,
} from '../model/useLiveAssignments.js'
import { useLiveClassrooms } from '../model/useLiveClassrooms.js'
import { ReportPicker, ToggleReport } from '../components/ClassReport.jsx'
import { learnerReports } from '../model/useClassActivity.js'
import { GroupAction, ReminderButton } from '../components/ClassActions.jsx'
import { ClassIcon } from '../components/ClassIcon.jsx'
import styles from './ClassesFlowPage.module.css'
import ui from './Assignments.module.css'

const assignmentIcons = { KANA_SET: 'pen', KANJI_SET: 'pen', GRAMMAR_SET: 'book', EXAM: 'file', GENERATED_EXAM: 'layers' }
const submissionTones = { SUBMITTED: 'success', IN_PROGRESS: 'warning', MISSED: 'danger' }

function LoadingOrError({ state, retry, href }) {
  if (state.loading) return <AsyncState state="loading" />
  if (state.error?.status === 401) return <AsyncState state="forbidden" title="Vui lòng đăng nhập"
    action={<a className={styles.link} href={href('account', 'login', 'guest')}>Đăng nhập</a>} />
  if (state.error?.status === 403) return <AsyncState state="forbidden" description={state.error.message} />
  return <AsyncState state="error" description={state.error?.message} action={<Button onClick={retry}>Thử lại</Button>} />
}

function AssignmentContentPicker({ model }) {
  const generated = model.type === 'GENERATED_EXAM'
  const glyphs = ['KANA_SET', 'KANJI_SET'].includes(model.type)
  const kana = model.type === 'KANA_SET'
  return <>
    <form className={ui.finder} onSubmit={model.search}>
      <Select label="Loại bài giao" value={model.type} onChange={model.changeType}>
        {Object.entries(liveAssignmentTypes).map(([type, label]) => <option key={type} value={type}>{label}</option>)}
      </Select>
      {!generated && <div className={ui.search}>
        <TextField type="search" key={model.type} name="search" label="Tìm nội dung giao" maxLength={100}
          placeholder={glyphs ? 'Chữ, cách đọc' : 'Từ khóa'} />
        <Button type="submit" variant="secondary"><ClassIcon name="search" />Tìm nội dung</Button>
      </div>}
    </form>
    {!generated && model.loading && <AsyncState state="loading" title="Đang tải nội dung…" />}
    {!generated && model.error && <AsyncState state="error" description={model.error.message} action={<Button onClick={model.retry}>Thử lại</Button>} />}
    {!generated && !model.loading && !model.error && model.items.length === 0 && <AsyncState state="empty" title="Không tìm thấy nội dung để giao" description="Thử tìm với từ khóa khác." />}
    {!generated && model.items.length > 0 && <fieldset className={styles.publicFields}>
      <legend>{model.type === 'EXAM' ? 'Chọn một đề đã công bố' : kana ? 'Chọn chữ Kana' : 'Chọn các mục trong bộ'}</legend>
      <div className={ui.options} data-glyphs={glyphs} data-kana={kana} tabIndex={0} role="region" aria-label="Danh sách mục có thể giao">
        {model.items.map((item) => {
          const selected = model.selected.some(({ id }) => id === item.id)
          return <label key={item.id}>
            <input name="content" type={model.type === 'EXAM' ? 'radio' : 'checkbox'} checked={selected}
              disabled={!selected && model.type !== 'EXAM' && model.selected.length >= 100} onChange={() => model.toggle(item)} />
            <span lang={glyphs ? 'ja' : undefined}>{item.title}</span>
            {!kana && <small>{item.level}</small>}
          </label>
        })}
      </div>
    </fieldset>}
  </>
}

function GeneratedExamFields({ formId }) {
  return <fieldset className={styles.publicFields + ' ' + ui.generated}>
    <legend>Cấu hình đề sinh riêng cho lớp</legend>
    <Select label="Cấp JLPT" name="level" form={formId} defaultValue="N5">
      <option value="N5">N5</option><option value="N4">N4</option>
    </Select>
    <TextField name="vocabulary_count" form={formId} label="Số câu Từ vựng và chữ" type="number" defaultValue={5}
      min={5} max={32767} required />
    <TextField name="grammar_reading_count" form={formId} label="Số câu Ngữ pháp và đọc hiểu" type="number" defaultValue={5}
      min={5} max={32767} required />
    <TextField name="listening_count" form={formId} label="Số câu Nghe" type="number" defaultValue={5} min={5} max={32767} required />
    <p className={ui.meta}>Cả lớp làm cùng một đề. Thời lượng lấy từ đề rút gọn đã công bố của cấp đã chọn.</p>
  </fieldset>
}

function AssignmentEditor({ classroom, actions, onBack }) {
  const content = useAssignmentContent()
  const formId = useId()
  const generated = content.type === 'GENERATED_EXAM'
  return <>
    <header className={styles.titleRow}>
      <div className={styles.header}><h1>Tạo bài giao</h1><p>{classroom.name}</p></div>
      <Button variant="secondary" disabled={actions.feedback.busy} onClick={onBack}>Về bài đã giao</Button>
    </header>
    <section className={ui.editor} aria-label="Tạo bài giao">
      <div className={styles.card}>
        <h2 className={ui.line}><ClassIcon name="book" />Nội dung bài giao</h2>
        <AssignmentContentPicker model={content} />
        {generated && <GeneratedExamFields formId={formId} />}
      </div>
      <form id={formId} className={styles.card}
        onSubmit={(event) => actions.create(event, classroom.id, content.type, content.selected, onBack)}>
        <h2 className={ui.line}><ClassIcon name="file" />Thông tin giao bài</h2>
        {!generated && <div className={ui.selection}>
          <strong aria-live="polite">Đã chọn {content.selected.length} mục</strong>
          {!content.selected.length && <p className={ui.meta}>Chọn nội dung để thêm vào bài giao.</p>}
          {content.selected.length > 0 && <div className={ui.chips}>
            {content.selected.map((item) => <Button variant="secondary" key={item.id} onClick={() => content.toggle(item)}
              aria-label={`Bỏ chọn ${item.title}`}><span lang={content.type.endsWith('SET') ? 'ja' : undefined}>{item.title}</span> <ClassIcon name="close" /></Button>)}
          </div>}
        </div>}
        <TextField name="title" label="Tên bài giao" maxLength={200} required />
        <TextField name="deadline" type="datetime-local" label="Hạn nộp (giờ Việt Nam)" required />
        {actions.feedback.error && <p className={styles.error} role="alert">{actions.feedback.error}</p>}
        <Button type="submit" disabled={actions.feedback.busy || (!generated && content.selected.length === 0)}>
          <ClassIcon name="arrow" />Giao bài
        </Button>
      </form>
    </section>
  </>
}

function AssignmentDetails({ assignment, href, gradebook }) {
  const { type, submission_status: progress, status, items } = assignment
  const open = status === 'OPEN'
  return <>
    <header className={ui.identity}>
      <span className={styles.iconBox}><ClassIcon name={assignmentIcons[type] ?? 'file'} /></span>
      <div>
        <p className={ui.category}>{liveAssignmentTypes[type] ?? 'Đề tự sinh'}{items.length > 0 && ' · ' + items.length + ' mục'}{href && ' · ' + assignment.class_name}</p>
        <h3>{assignment.title}</h3>
      </div>
      <div className={ui.badges}>
        {href ? <>
          <Badge tone={submissionTones[progress]}>{submissionStatusLabels[progress]}</Badge>
          {assignment.is_late && <Badge tone="warning">Trễ</Badge>}
          {!open && <span className={ui.closed}>Bài đã đóng</span>}
        </> : <>
          {open ? <Badge tone="success">Đang mở</Badge> : <span className={ui.closed}>Đã đóng</span>}
          {open && <Badge tone={assignment.pending_count ? 'warning' : 'neutral'}>Chưa nộp {assignment.pending_count}</Badge>}
        </>}
      </div>
    </header>
    <div className={ui.metadata}>
      <p className={ui.line}><ClassIcon name="calendar" /><span>Hạn nộp <time dateTime={assignment.due_at}>{formatDeadline(assignment.due_at)}</time></span></p>
      {gradebook && <a className={styles.link} href={gradebook}><ClassIcon name="chart" />Xem bảng điểm</a>}
      {assignment.submitted_at && <p className={ui.line}><ClassIcon name="check" /><span>Đã nộp <time dateTime={assignment.submitted_at}>{formatDeadline(assignment.submitted_at)}</time></span></p>}
      {typeof assignment.exam_score === 'number' && <strong>Điểm thi thử {assignment.exam_score}/180</strong>}
    </div>
    {assignment.exam_title && assignment.exam_title !== assignment.title && <p>{assignment.exam_title}</p>}
    {items.length > 0 && <details className={ui.contents}>
      <summary>Nội dung bài giao</summary>
      <ul>{items.map((item) => {
        const link = href && type === 'GRAMMAR_SET' && open && progress !== 'SUBMITTED'
          ? href('practice', 'grammar') + '?' + new URLSearchParams({ item: item.id, level: item.level }) : null
        return <li key={item.id}>
          {link ? <a href={link}><span lang="ja">{item.title}</span> <small>{item.level === 'INTRO' ? 'Nhập môn' : item.level}</small><ClassIcon name="arrow" /></a>
            : <span><span lang="ja">{item.title}</span> <small>{item.level === 'INTRO' ? 'Nhập môn' : item.level}</small></span>}
        </li>
      })}</ul>
    </details>}
  </>
}

const teachingFilters = { ALL: 'Tất cả', OPEN: 'Đang mở', CLOSED: 'Đã đóng' }
const learningFilters = { ALL: 'Tất cả', TODO: 'Cần làm', SUBMITTED: 'Đã nộp', MISSED: 'Bỏ lỡ' }

function AssignmentList({ items, teaching = false, children }) {
  const [filter, setFilter] = useState('ALL')
  const filters = teaching ? teachingFilters : learningFilters
  function matches(item, key) {
    if (key === 'ALL') return true
    if (teaching) return item.status === key
    if (key === 'TODO') return ['NOT_STARTED', 'IN_PROGRESS'].includes(item.submission_status)
    return item.submission_status === key
  }
  const visible = items.filter((item) => matches(item, filter))
  return <section className={styles.stack} aria-label={teaching ? 'Bài đã giao' : 'Danh sách bài được giao'}>
    <div className={ui.tabs} role="group" aria-label="Lọc theo trạng thái">
      {Object.entries(filters).map(([key, label]) => <Button key={key} variant="text" aria-pressed={key === filter}
        onClick={() => setFilter(key)}>{label}<span>{items.filter((item) => matches(item, key)).length}</span></Button>)}
    </div>
    {visible.map(children)}
    {!visible.length && <AsyncState state="empty" title="Không có bài giao ở trạng thái này"
      action={<Button variant="secondary" onClick={() => setFilter('ALL')}>Xem tất cả</Button>} />}
  </section>
}

function TeacherAssignmentsPage({ href }) {
  const classId = new URLSearchParams(window.location.search).get('class') ?? ''
  const { items: classrooms, active, select, state: classState, reload } = useLiveClassrooms('teacher', classId)
  const data = useAssignmentList('teacher')
  const [batchNotice, setBatchNotice] = useState('')
  const actions = useAssignmentMutations(data.upsert)
  const [closing, setClosing] = useState(null)
  const [showCreate, setShowCreate] = useState(false)
  const editable = active?.status === 'ACTIVE'
  const header = <header className={styles.titleRow}>
    <div className={styles.header}>
      <h1>Bài giao của lớp</h1>
      <p>Quản lý hạn nộp và nhắc học viên hoàn thành bài.</p>
    </div>
    {editable && !data.loading && !data.error && <Button onClick={() => { actions.clearFeedback(); setShowCreate(true) }}><ClassIcon name="plus" />Tạo bài giao</Button>}
  </header>
  if (classState.loading || classState.error) return <>{header}<LoadingOrError state={classState} retry={reload} href={href} /></>
  if (data.loading || data.error) return <>{header}<LoadingOrError state={data} retry={data.retry} href={href} /></>
  if (!active) return <>{header}<AsyncState state="empty" title="Bạn chưa tạo lớp nào"
    action={<a className={styles.link} href={href('classes', 'roster')}>Tạo lớp</a>} /></>

  const assignments = data.items.filter(({ class_id }) => class_id === active.id)
  if (showCreate && editable) return <AssignmentEditor classroom={active} actions={actions} onBack={() => { actions.clearFeedback(); setShowCreate(false) }} />

  return <>
    {header}
    <section className={ui.toolbar} aria-label="Quản lý bài giao">
      <Select label="Chọn lớp" value={active.id} disabled={actions.feedback.busy} onChange={(event) => {
        select(event.target.value)
        setBatchNotice('')
      }}>
        {classrooms.map((classroom) => <option key={classroom.id} value={classroom.id}>{classroom.name}</option>)}
      </Select>
      {editable ? <GroupAction key={active.id} classroom={active} assignments={assignments} refresh={(count) => {
        setBatchNotice('Đã gia hạn ' + count + ' bài giao.')
        data.retry()
      }} /> : <Badge>Lớp đã lưu trữ</Badge>}
    </section>
    {batchNotice && <p className={styles.status} role="status">{batchNotice}</p>}
    {actions.feedback.message && <p className={styles.status} role="status">{actions.feedback.message}</p>}
    {actions.feedback.error && !closing && <p className={styles.error} role="alert">{actions.feedback.error}</p>}
    {!assignments.length ? <AsyncState state="empty" title="Lớp chưa có bài giao" /> :
      <AssignmentList key={active.id} items={assignments} teaching>{(assignment) => (
        <article className={styles.card + ' ' + ui.task} key={assignment.id}>
          <AssignmentDetails assignment={assignment} gradebook={gradebookHref(href, assignment)} />
          {editable && assignment.status === 'OPEN' && <div className={ui.tools}>
            <form key={assignment.due_at} onSubmit={(event) => actions.edit(event, assignment)}>
              <TextField name="deadline" type="datetime-local" label="Hạn nộp mới (giờ Việt Nam)"
                defaultValue={toVietnamInput(assignment.due_at)} required />
              <Button type="submit" variant="secondary" disabled={actions.feedback.busy}>Lưu hạn nộp</Button>
            </form>
            <ReminderButton assignment={assignment} />
            <Button variant="text" className={ui.close} disabled={actions.feedback.busy} onClick={() => setClosing(assignment)}>Đóng bài giao</Button>
          </div>}
        </article>
      )}</AssignmentList>}
    {closing && <Dialog open onClose={() => setClosing(null)} title="Đóng bài giao" description="Bài chưa nộp sẽ được đánh dấu bỏ lỡ.">
      <strong>{closing.title}</strong>
      {actions.feedback.error && <p className={styles.error} role="alert">{actions.feedback.error}</p>}
      <div className={styles.actions}>
        <Button variant="secondary" disabled={actions.feedback.busy} onClick={() => setClosing(null)}>Hủy</Button>
        <Button variant="danger" disabled={actions.feedback.busy} onClick={() => actions.close(closing, () => setClosing(null))}>Xác nhận đóng</Button>
      </div>
    </Dialog>}
  </>
}

function LearnerAssignmentsPage({ href }) {
  const data = useAssignmentList('learner')
  const exam = useExamStart(href)
  const header = <header className={styles.header}>
    <h1>Bài được giao</h1>
    <p>Chọn nội dung để làm bài và xem phản hồi từ giáo viên.</p>
  </header>
  if (data.loading || data.error) return <>{header}<LoadingOrError state={data} retry={data.retry} href={href} /></>
  if (!data.items.length) return <>{header}<AsyncState state="empty" title="Bạn chưa có bài được giao"
    action={<a className={styles.link} href={href('classes', 'roster')}>Lớp của tôi</a>} /></>

  return <>
    {header}
    {exam.error && <p className={styles.error} role="alert">{exam.error.message}</p>}
    <div className={ui.learning}>
      <AssignmentList items={data.items}>{(assignment) => (
        <article className={styles.card + ' ' + ui.task} key={assignment.id}>
          <AssignmentDetails assignment={assignment} href={href} />
          {['KANA_SET', 'KANJI_SET'].includes(assignment.type) && assignment.status === 'OPEN' &&
            assignment.submission_status !== 'SUBMITTED' &&
            <>
              <p className={ui.meta}>Bạn có thể luyện thử. Kết quả luyện viết chưa được lưu vào bảng điểm lớp.</p>
              <a className={styles.link} href={href('practice', 'writing')}>Mở trang luyện viết <ClassIcon name="arrow" /></a>
            </>}
          {['EXAM', 'GENERATED_EXAM'].includes(assignment.type) && assignment.exam_id && assignment.status === 'OPEN' && assignment.submission_status !== 'SUBMITTED' &&
            <Button className={ui.start} disabled={exam.busy} onClick={() => exam.start(assignment.exam_id, 'MOCK')}>Mở đề thi thử <ClassIcon name="arrow" /></Button>}
          <div className={ui.reports}>
            <ToggleReport report="submissionReceipt" firstId={assignment.id} />
            {assignment.type === 'GRAMMAR_SET' && <ToggleReport report="grammarChecklist" firstId={assignment.id} />}
          </div>
        </article>
      )}</AssignmentList>
      <ReportPicker title="Theo dõi bài của tôi" choices={learnerReports} />
    </div>
  </>
}

export function LiveAssignmentsPage({ role, href }) {
  return role === 'teacher' ? <TeacherAssignmentsPage href={href} /> : <LearnerAssignmentsPage href={href} />
}
