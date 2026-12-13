import { useEffect, useRef, useState } from 'react'
import { AsyncState, Badge, Button, Dialog, Select, TextField } from '../../../shared/ui/index.js'
import { Furigana } from '../../../shared/ui/Furigana.jsx'
import { ExamMedia } from '../components/ExamMedia.jsx'
import { examSections } from '../model/liveExam.js'
import { useContentModeration } from '../model/useContentModeration.js'
import styles from './ExamsFlowPage.module.css'

const sourceNames = { SELF: 'Tự biên soạn', AI_ASSISTED: 'AI hỗ trợ', REFERENCE: 'Tham khảo', TATOEBA: 'Tatoeba' }
const formatDate = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh' })

export function ContentModerationPage({ href }) {
  const model = useContentModeration()
  const { entry, queue, detail } = model
  const snapshot = detail?.value
  const details = useRef(null)

  useEffect(() => {
    if (entry) details.current?.focus()
  }, [entry])
  return (
    <div className={styles.shell}>
      <header className={styles.heading}><h1>Hậu kiểm nội dung</h1></header>
      <section className={styles.panel} aria-label="Hàng chờ hậu kiểm" aria-busy={!queue}>
        <div className={styles.grid}>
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
        {queue?.value?.items.length === 0 && <AsyncState state="empty" title="Không có nội dung phù hợp" />}
        {queue?.value?.items.map((item) => <article key={item.kind + ':' + item.id} className={styles.entry}>
          <h2>{item.title}</h2>
          <EntryBadges entry={item} />
          <p>Đăng lúc <time dateTime={item.published_at}>{formatDate.format(new Date(item.published_at))}</time></p>
          <Button variant="secondary" onClick={() => model.select(item)} disabled={model.busy}
            aria-pressed={entry?.kind === item.kind && entry?.id === item.id}>Xem nội dung</Button>
        </article>)}
        {(model.page > 1 || queue?.value?.has_more) && <div className={styles.row}>
          <Button variant="secondary" disabled={model.page === 1 || model.busy}
            onClick={() => model.changePage(model.page - 1)}>Trang trước</Button>
          <span>Trang {model.page}</span>
          <Button variant="secondary" disabled={!queue?.value?.has_more || model.busy}
            onClick={() => model.changePage(model.page + 1)}>Trang sau</Button>
        </div>}
      </section>
      {model.message && <p role={model.message.success ? 'status' : 'alert'}>{model.message.text}</p>}
      {entry && <section ref={details} tabIndex={-1} className={styles.panel} aria-label="Chi tiết hậu kiểm" aria-busy={!detail}>
        {!detail && <AsyncState state="loading" title="Đang tải nội dung…" />}
        {detail?.error && <ModerationError error={detail.error} href={href} retry={model.refresh} />}
        {snapshot && <ReviewDetail key={entry.kind + ':' + entry.id} detail={snapshot} model={model} />}
      </section>}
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
    <h2>{entry.title}</h2>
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
      {questions.map((question, index) => <ReviewQuestion key={question.id} question={question} number={index + 1} />)}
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
        <div className={styles.row}>
          <Button variant="secondary" disabled={model.busy} onClick={() => setAction(null)}>Hủy</Button>
          <Button type="submit" disabled={model.busy} variant={action === 'hide' ? 'danger' : 'primary'}>Xác nhận</Button>
        </div>
      </form>
    </Dialog>
  </>
}

function EntryBadges({ entry }) {
  return <div className={styles.row}>
    <Badge>{entry.kind === 'exams' ? 'Đề JLPT' : 'Ngữ pháp'}</Badge>
    <Badge>{entry.level}</Badge>
    {entry.version_no && <Badge>Phiên bản {entry.version_no}</Badge>}
    {entry.ai_assisted && <Badge>AI hỗ trợ</Badge>}
    <Badge>{entry.status === 'HIDDEN' ? 'Đã gỡ' : 'Đang đăng'}</Badge>
    <Badge>{entry.reviewed_at ? 'Đã kiểm' : 'Chưa hậu kiểm'}</Badge>
  </div>
}

function ReviewQuestion({ question, number }) {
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
  </details>
}

function ModerationError({ error, href, retry }) {
  if (error.status === 401) return <AsyncState state="forbidden" title="Đăng nhập để hậu kiểm"
    action={<a href={href('account', 'login', 'guest')}>Đăng nhập</a>} />
  if (error.status === 403) return <AsyncState state="forbidden" description="Chỉ Admin được hậu kiểm nội dung." />
  return <AsyncState state="error" title="Không thể tải dữ liệu hậu kiểm" description={error.message}
    action={<Button variant="secondary" onClick={retry}>Thử lại</Button>} />
}
