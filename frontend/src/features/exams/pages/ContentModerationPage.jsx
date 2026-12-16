import { useState } from 'react'
import { AsyncState, Badge, Button, Dialog, Select, Table, TextField } from '../../../shared/ui/index.js'
import { Furigana } from '../../../shared/ui/Furigana.jsx'
import { ExamMedia } from '../components/ExamMedia.jsx'
import { examSections } from '../model/liveExam.js'
import { useContentModeration } from '../model/useContentModeration.js'
import styles from './ExamsFlowPage.module.css'

const sourceNames = { SELF: 'Tự biên soạn', AI_ASSISTED: 'AI hỗ trợ', REFERENCE: 'Tham khảo', TATOEBA: 'Tatoeba' }
const statusNames = { DRAFT: 'Nháp', PUBLISHED: 'Đã đăng', HIDDEN: 'Đã gỡ', ARCHIVED: 'Đã lưu trữ' }
const formatDate = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh' })
const columns = [
  { key: 'title', label: 'Nội dung' }, { key: 'status', label: 'Trạng thái' },
  { key: 'date', label: 'Đăng lúc' }, { key: 'action', label: 'Thao tác' },
]

export function ContentModerationPage({ href }) {
  const model = useContentModeration()
  const { entry, queue, detail } = model
  const snapshot = detail?.value
  const rows = queue?.value?.items.map((item) => ({
    id: item.kind + ':' + item.id,
    title: <div className={styles.queueTitle}>
      <strong>{item.title}</strong>
      <EntryMeta entry={item} />
    </div>,
    status: <EntryStatus entry={item} />,
    date: <time dateTime={item.published_at}>{formatDate.format(new Date(item.published_at))}</time>,
    action: <Button variant="text" onClick={() => model.select(item)} disabled={model.busy}
      aria-label={'Xem nội dung ' + item.title}>Xem nội dung</Button>,
  }))
  return (
    <div className={styles.shell + ' ' + styles.moderationPage}>
      <header className={styles.heading}>
        <h1>Hậu kiểm nội dung</h1>
        <p>Hậu kiểm sau xuất bản. Nội dung có AI hỗ trợ được ưu tiên, sau đó đến nội dung đăng sớm hơn.</p>
        <p><a href={href('dictionary', 'reports', 'admin')}>Mở hàng chờ báo lỗi nội dung</a></p>
        <p>Báo lỗi không tự gỡ nội dung. Kiểm tra nội dung trước khi gỡ hoặc khôi phục tại đây.</p>
      </header>
      <section className={styles.shell} aria-label="Hàng chờ hậu kiểm" aria-busy={!queue}>
        <div className={styles.filters}>
          <Select label="Trạng thái" value={model.state} onChange={model.changeState} disabled={model.busy}>
            <option value="PENDING">Chưa hậu kiểm</option><option value="REVIEWED">Đã kiểm</option>
            <option value="HIDDEN">Đã gỡ</option><option value="ALL">Tất cả</option>
          </Select>
          <Select label="Nguồn nội dung" value={model.source} onChange={model.changeSource} disabled={model.busy}>
            <option value="">Tất cả nguồn</option><option value="AI_ASSISTED">AI hỗ trợ</option><option value="OTHER">Nguồn khác</option>
          </Select>
        </div>
        {!queue && <AsyncState state="loading" title="Đang tải hàng chờ hậu kiểm…" />}
        {queue?.error && <ModerationError error={queue.error} href={href} retry={model.refresh} />}
        {rows?.length === 0 && <AsyncState state="empty" title="Không có nội dung phù hợp" />}
        {Boolean(rows?.length) && <div className={styles.panel + ' ' + styles.queuePanel}>
          <Table caption="Hậu kiểm và trạng thái nội dung" columns={columns} rows={rows} />
        </div>}
        {(model.page > 1 || queue?.value?.has_more) && <div className={styles.row}>
          <Button variant="secondary" disabled={model.page === 1 || model.busy}
            onClick={() => model.changePage(model.page - 1)}>Trang trước</Button>
          <span>Trang {model.page}</span>
          <Button variant="secondary" disabled={!queue?.value?.has_more || model.busy}
            onClick={() => model.changePage(model.page + 1)}>Trang sau</Button>
        </div>}
      </section>
      {entry && <Dialog open onClose={() => model.select(null)} title={entry.title}>
        <section className={styles.reviewDrawer} aria-label="Chi tiết hậu kiểm" aria-busy={!detail}>
          {!detail && <AsyncState state="loading" title="Đang tải nội dung…" />}
          {detail?.error && <ModerationError error={detail.error} href={href} retry={model.refresh} />}
          {model.message && <p role={model.message.success ? 'status' : 'alert'}>{model.message.text}</p>}
          {snapshot && <ReviewDetail key={entry.kind + ':' + entry.id} detail={snapshot} model={model} />}
          <Button variant="text" disabled={model.busy} onClick={() => model.select(null)}>Đóng chi tiết</Button>
        </section>
      </Dialog>}
      {model.itemTarget && <QuestionModerationDialog key={model.itemTarget.kind + ':' + model.itemTarget.id} model={model} href={href} />}
    </div>
  )
}

function ReviewDetail({ detail, model }) {
  const { entry, examples, questions } = detail
  const [action, setAction] = useState(null)

  async function submit(event) {
    event.preventDefault()
    const reason = new FormData(event.currentTarget).get('reason')
    if (await model.change(action, reason)) setAction(null)
  }

  return <>
    <EntryBadges entry={entry} />
    {entry.hidden_reason && <p>Lý do gỡ: {entry.hidden_reason}</p>}
    <ul>
      <li>Kiểm tra cách đọc và câu tiếng Nhật có tự nhiên.</li>
      <li>Đối chiếu đáp án đúng, giải thích và trình độ {entry.level}.</li>
      <li>Kiểm tra nguồn và dấu hiệu chép đề JLPT thật.</li>
    </ul>
    {detail.structure && <p>Cấu trúc <Furigana text={detail.structure} /></p>}
    {detail.explanation && <p>{detail.explanation}</p>}
    {detail.source && <p>Nguồn bài học {sourceNames[detail.source]}{detail.source_note && ' · ' + detail.source_note}</p>}
    {examples.length > 0 && <div><h3>Ví dụ</h3><ul>
      {examples.map((item) => <li key={item.id}>
        <Furigana text={item.sentence_ja} />{item.meaning_vi && ' · ' + item.meaning_vi}
        <p>{sourceNames[item.source]}{item.source_ref && ' · ' + item.source_ref}</p>
      </li>)}
    </ul></div>}
    {questions.length > 0 && <div><h3>{entry.kind === 'exams' ? 'Câu hỏi' : 'Bài tập'}</h3>
      {questions.map((question, index) => <ReviewQuestion key={question.id} question={question} number={index + 1}
        canModerate={entry.kind === 'exams'} onModerate={(kind, id) => model.openItem({ kind, id })} />)}
    </div>}
    <div className={styles.row}>
      {!entry.reviewed_at && <Button disabled={model.busy} onClick={() => model.change('review')}>Đánh dấu đã kiểm</Button>}
      {entry.status === 'PUBLISHED'
        ? <Button variant="danger" disabled={model.busy} onClick={() => setAction('hide')}>Gỡ nội dung</Button>
        : <Button variant="secondary" disabled={model.busy} onClick={() => setAction('restore')}>Khôi phục</Button>}
    </div>
    <Dialog open={Boolean(action)} onClose={() => setAction(null)} title={action === 'hide' ? 'Gỡ nội dung?' : 'Khôi phục nội dung?'}>
      <form className={styles.form} onSubmit={submit}>
        <TextField key={action} name="reason" label="Lý do" required={action === 'hide'} maxLength={1000} />
        {action && model.message && !model.message.success && <p role="alert">{model.message.text}</p>}
        <div className={styles.row}>
          <Button variant="secondary" disabled={model.busy} onClick={() => setAction(null)}>Hủy</Button>
          <Button type="submit" disabled={model.busy} variant={action === 'hide' ? 'danger' : 'primary'}>Xác nhận</Button>
        </div>
      </form>
    </Dialog>
  </>
}

function EntryMeta({ entry }) {
  return <div className={styles.row}>
    <Badge>{entry.kind === 'exams' ? 'Đề JLPT' : 'Ngữ pháp'}</Badge>
    <Badge>{entry.level}</Badge>
    {entry.version_no && <Badge>Phiên bản {entry.version_no}</Badge>}
    {entry.ai_assisted && <Badge tone="warning">AI hỗ trợ</Badge>}
  </div>
}

function EntryStatus({ entry }) {
  return <div className={styles.queueStatus}>
    <Badge tone={entry.status === 'HIDDEN' ? 'danger' : 'success'}>{entry.status === 'HIDDEN' ? 'Đã gỡ' : 'Đang đăng'}</Badge>
    <Badge tone={entry.reviewed_at ? 'success' : 'warning'}>{entry.reviewed_at ? 'Đã kiểm' : 'Chưa hậu kiểm'}</Badge>
  </div>
}

function EntryBadges({ entry }) {
  return <div className={styles.row}><EntryMeta entry={entry} /><EntryStatus entry={entry} /></div>
}

function ReviewQuestion({ question, number, canModerate, onModerate }) {
  return <details className={styles.entry}>
    <summary>Câu {number}{question.section && ' · ' + examSections[question.section]}</summary>
    {question.group && <>
      {question.group.passage && <p><Furigana text={question.group.passage} /></p>}
      <ExamMedia audioKey={question.group.audio_key} imageKey={question.group.image_key} />
      {question.group.source && <p>Nguồn nhóm câu {sourceNames[question.group.source]}{question.group.source_note && ' · ' + question.group.source_note}</p>}
    </>}
    <p><Furigana text={question.prompt} /></p>
    <ExamMedia audioKey={question.audio_key} imageKey={question.image_key} />
    <ol>{question.options.map((option) => <li key={option.option_no} value={option.option_no}>
      <Furigana text={option.text} />{option.is_correct && <strong> · Đúng</strong>}
    </li>)}</ol>
    {question.explanation && <p><Furigana text={question.explanation} /></p>}
    {question.source && <p>Nguồn câu hỏi {sourceNames[question.source]}{question.source_note && ' · ' + question.source_note}</p>}
    {canModerate && <div className={styles.row}>
      <Button variant="secondary" onClick={() => onModerate('QUESTION', question.id)}>Hậu kiểm câu hỏi</Button>
      {question.group && <Button variant="secondary" onClick={() => onModerate('QUESTION_GROUP', question.group.id)}>Hậu kiểm nhóm câu</Button>}
    </div>}
  </details>
}

function QuestionModerationDialog({ model, href }) {
  const [confirm, setConfirm] = useState(false)
  const target = model.itemTarget
  const detail = model.itemDetail?.value
  const error = model.itemDetail?.error
  const item = target.kind === 'QUESTION' ? detail?.question : detail?.group
  const hidden = Boolean(item?.taken_down_at)

  async function submit(event) {
    event.preventDefault()
    const reason = new FormData(event.currentTarget).get('reason')
    if (await model.changeItem(hidden ? 'restore' : 'hide', reason)) setConfirm(false)
  }

  return <Dialog open onClose={model.closeItem}
    title={target.kind === 'QUESTION' ? 'Hậu kiểm câu hỏi' : 'Hậu kiểm nhóm câu hỏi'}>
    <section className={styles.reviewDrawer} aria-busy={!model.itemDetail}>
      {!model.itemDetail && <AsyncState state="loading" title="Đang tải chi tiết và đề bị ảnh hưởng…" />}
      {error && <ModerationError error={error} href={href} retry={model.refresh} />}
      {item && <>
        <p>{target.kind === 'QUESTION' ? item.prompt : 'Nhóm ' + item.id}</p>
        <div className={styles.row}>
          <Badge>{hidden ? 'Đã gỡ' : 'Đang sử dụng'}</Badge>
          {item.level && <Badge>{item.level}</Badge>}
          {item.section && <Badge>{examSections[item.section]}</Badge>}
        </div>
        {item.take_down_reason && <p>Lý do gỡ: {item.take_down_reason}</p>}
        {target.kind === 'QUESTION' && <ol>{item.options.map((option) =>
          <li key={option.option_no}>{option.text}{option.is_correct && ' · Đáp án đúng'}</li>)}</ol>}
        {target.kind === 'QUESTION_GROUP' && <>
          {item.passage && <p>{item.passage}</p>}
          {item.audio_key && <ExamMedia audioKey={item.audio_key} />}
          {item.image_key && <ExamMedia imageKey={item.image_key} />}
          <h3>Câu trong nhóm</h3>
          {detail.questions.map((question) => <p key={question.id}>{question.prompt}</p>)}
        </>}
        <h3>Đề bị ảnh hưởng</h3>
        {!detail.affected_exams.length && <AsyncState state="empty" title="Không có đề bị ảnh hưởng" />}
        {detail.affected_exams.map((exam) => <p key={exam.id}>
          {exam.title} · {exam.level} · {exam.exam_type === 'GENERATED' ? 'Đề sinh' : exam.exam_type}
          {exam.status ? ' · ' + (statusNames[exam.status] ?? exam.status) : ' · Đề sinh'}
        </p>)}
        {model.itemMessage && <p role={model.itemMessage.success ? 'status' : 'alert'}>{model.itemMessage.text}</p>}
        {!confirm
          ? <div className={styles.row}>
            <Button variant="secondary" disabled={model.itemBusy} onClick={model.closeItem}>Đóng</Button>
            <Button variant={hidden ? 'primary' : 'danger'} disabled={model.itemBusy} onClick={() => setConfirm(true)}>
              {hidden ? 'Khôi phục nội dung' : 'Gỡ nội dung'}
            </Button>
          </div>
          : <form className={styles.form} onSubmit={submit}>
            <p>{hidden ? 'Xác nhận khôi phục nội dung này?' : 'Gỡ sẽ chặn nội dung khỏi đề mới; các đề hiện có giữ nguyên trạng thái.'}</p>
            {!hidden && <TextField name="reason" label="Lý do gỡ" required maxLength={1000} />}
            <div className={styles.row}>
              <Button type="button" variant="secondary" disabled={model.itemBusy} onClick={() => setConfirm(false)}>Hủy</Button>
              <Button type="submit" variant={hidden ? 'primary' : 'danger'} disabled={model.itemBusy}>
                {hidden ? 'Xác nhận khôi phục' : 'Xác nhận gỡ'}
              </Button>
            </div>
          </form>}
      </>}
      <Button variant="text" disabled={model.itemBusy} onClick={model.closeItem}>Đóng chi tiết câu/nhóm</Button>
    </section>
  </Dialog>
}

function ModerationError({ error, href, retry }) {
  if (error.status === 401) return <AsyncState state="forbidden" title="Đăng nhập để hậu kiểm"
    action={<a href={href('account', 'login', 'guest')}>Đăng nhập</a>} />
  if (error.status === 403) return <AsyncState state="forbidden" description="Chỉ Admin được hậu kiểm nội dung." />
  return <AsyncState state="error" title="Không thể tải dữ liệu hậu kiểm" description={error.message}
    action={<Button variant="secondary" onClick={retry}>Thử lại</Button>} />
}
