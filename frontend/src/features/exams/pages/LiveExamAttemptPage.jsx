import { useState } from 'react'
import { AsyncState, Badge, Button, Dialog } from '../../../shared/ui/index.js'
import { Furigana } from '../../../shared/ui/Furigana.jsx'
import { ExamMedia } from '../components/ExamMedia.jsx'
import { examModes, examSections, examStates, formatTimer } from '../model/liveExam.js'
import { useExamAttempt } from '../model/useExamAttempt.js'
import styles from './ExamsFlowPage.module.css'

export function LiveExamAttemptPage({ href }) {
  const id = new URLSearchParams(window.location.search).get('attempt')
  if (!id) return <AsyncState state="empty" title="Chưa chọn lượt làm đề"
    action={<a href={href('exams', 'catalog')}>Về kho đề</a>} />
  return <ExamAttempt key={id} id={id} href={href} />
}

function ExamAttempt({ id, href }) {
  const model = useExamAttempt(id)
  const [confirmation, setConfirmation] = useState(null)
  const { state, timer, busy } = model
  let content = <AsyncState state="loading" title="Đang tải lượt làm đề…" />
  if (model.error) content = <AttemptError error={model.error} href={href} retry={model.retry} />
  if (state) {
    const { active_section: section, attempt, questions } = state
    const isOngoing = attempt.status === 'IN_PROGRESS'
    const locked = !isOngoing || busy || timer === 0
    content = <>
      <section className={styles.panel} aria-label="Thông tin lượt làm đề">
        <h2>{attempt.exam_title}</h2>
        <div className={styles.row}>
          <Badge>{attempt.level}</Badge><Badge>{examModes[attempt.mode]}</Badge><Badge>{examStates[attempt.status]}</Badge>
        </div>
        {section && <p>{examSections[section]} · {questions.filter((question) => question.selected_option).length}/{questions.length} đã trả lời</p>}
        {timer !== null && <span className={styles.timer} aria-label="Thời gian còn lại" role="timer">{formatTimer(timer)}</span>}
        {state.result && <Result result={state.result} xp={attempt.xp_awarded} />}
        {attempt.status === 'ABANDONED' && <p>Lượt này đã kết thúc và không tính điểm.</p>}
        {isOngoing && <p>{attempt.mode === 'MOCK' ? 'Phần đã nộp sẽ đóng.' : 'Lựa chọn đầu tiên của mỗi câu được tính vào kết quả.'}</p>}
      </section>
      {model.message && <p role="status">{model.message}</p>}
      <section className={styles.shell} aria-label={isOngoing ? 'Câu hỏi' : 'Xem lại câu hỏi'}>
        {questions.map((question, index) => <ExamQuestion key={question.id} question={question}
          number={index + 1} locked={locked} onSelect={model.save} />)}
      </section>
      {isOngoing && <div className={styles.row}>
        <Button disabled={locked} onClick={() => setConfirmation({ type: 'submit', section })}>
          {section === 'PRACTICE' || section === 'LISTENING' ? 'Nộp bài' : 'Nộp phần này'}
        </Button>
        <Button variant="danger" disabled={busy} onClick={() => setConfirmation({ type: 'abandon', section })}>Bỏ lượt</Button>
      </div>}
      <Dialog open={Boolean(confirmation)} onClose={() => setConfirmation(null)}
        title={confirmation?.type === 'abandon' ? 'Bỏ lượt làm đề?' : 'Xác nhận nộp'}
        description={confirmation?.type === 'abandon' ? 'Các câu đã chọn sẽ không được tính điểm.' : 'Sau khi nộp, các lựa chọn của phần này sẽ đóng.'}>
        <div className={styles.row}>
          <Button variant="secondary" onClick={() => setConfirmation(null)}>Quay lại</Button>
          <Button disabled={!isOngoing || busy || confirmation?.section !== section}
            onClick={() => {
              if (confirmation.type === 'abandon') model.abandon()
              else model.submit()
              setConfirmation(null)
            }}>Xác nhận</Button>
        </div>
      </Dialog>
    </>
  }

  return (
    <div className={styles.shell}>
      <header className={styles.heading}>
        <h1>Làm đề JLPT</h1>
        <a className={styles.link} href={href('exams', 'history')}>Về lịch sử làm đề</a>
      </header>
      {content}
    </div>
  )
}

function ExamQuestion({ question, number, locked, onSelect }) {
  const review = question.feedback
  return (
    <article className={styles.panel}>
      <h3>Câu {number} · {examSections[question.section]}</h3>
      {question.group && <div>
        {question.group.passage && <p><Furigana text={question.group.passage} /></p>}
        <ExamMedia audioKey={question.group.audio_key} imageKey={question.group.image_key} />
      </div>}
      <p><Furigana text={question.prompt} /></p>
      <ExamMedia audioKey={question.audio_key} imageKey={question.image_key} />
      <fieldset disabled={locked || Boolean(review)} className={styles.choices}>
        <legend>{question.type === 'STAR_ORDER' ? 'Chọn thành phần ở vị trí ★' : 'Chọn một phương án'}</legend>
        {question.options.map((option) => <label key={option.option_no}>
          <input type="radio" name={'question-' + question.id} value={option.option_no}
            checked={question.selected_option === option.option_no}
            onChange={() => onSelect(question.id, option.option_no)} />
          <Furigana text={option.content} />
        </label>)}
      </fieldset>
      {review && <div>
        {review.correct_option && <p>Đáp án đúng: phương án {review.correct_option}.</p>}
        {review.explanation && <p><Furigana text={review.explanation} /></p>}
      </div>}
    </article>
  )
}

function Result({ result, xp }) {
  return <div>
    <h3>Kết quả</h3>
    <p>Tổng điểm {result.total_score ?? '—'}/180 · +{xp} XP</p>
    <p>Kiến thức và đọc hiểu {result.language_score ?? '—'}/120 · Nghe {result.listening_score ?? '—'}/60</p>
    {result.is_passed !== null && <p><strong>{result.is_passed ? 'Đỗ' : 'Trượt'}{result.is_provisional ? ' dự kiến' : ''}</strong></p>}
    <p className={styles.detail}>Điểm luyện tập · Không phải kết quả JLPT chính thức.</p>
  </div>
}

function AttemptError({ error, href, retry }) {
  if (error.status === 401) return <AsyncState state="forbidden" title="Đăng nhập để làm đề"
    action={<a href={href('account', 'login', 'guest')}>Đăng nhập</a>} />
  if (error.status === 403) return <AsyncState state="forbidden" />
  if (error.status === 404) return <AsyncState state="empty" title="Không tìm thấy lượt làm đề"
    action={<a href={href('exams', 'history')}>Về lịch sử</a>} />
  return <AsyncState state="error" title="Không thể tải lượt làm đề" description={error.message}
    action={<Button variant="secondary" onClick={retry}>Thử lại</Button>} />
}
