import { useRef, useState } from 'react'
import { AsyncState, Badge, Button, Dialog } from '../../../shared/ui/index.js'
import { Furigana } from '../../../shared/ui/Furigana.jsx'
import { reportHref } from '../../dictionary/index.js'
import { ExamMedia } from '../components/ExamMedia.jsx'
import { examModes, examSections, examStates, formatTimer } from '../model/liveExam.js'
import { useExamAttempt } from '../model/useExamAttempt.js'
import styles from './ExamsFlowPage.module.css'

const mockSections = ['VOCABULARY', 'GRAMMAR_READING', 'LISTENING']

export function LiveExamAttemptPage({ href }) {
  const id = new URLSearchParams(window.location.search).get('attempt')
  if (!id) return <AsyncState state="empty" title="Chưa chọn lượt làm đề"
    action={<a href={href('exams', 'catalog')}>Về kho đề</a>} />
  return <ExamAttempt key={id} id={id} href={href} />
}

function ExamAttempt({ id, href }) {
  const model = useExamAttempt(id)
  const [confirmation, setConfirmation] = useState(null)
  const [cursor, setCursor] = useState(null)
  const prompt = useRef(null)
  const { state, timer, busy } = model
  let content = <AsyncState state="loading" title="Đang tải lượt làm đề…" />
  if (model.error) content = <AttemptError error={model.error} href={href} retry={model.retry} />
  if (state) {
    const { active_section: section, attempt, questions } = state
    const isOngoing = attempt.status === 'IN_PROGRESS'
    const locked = !isOngoing || busy || timer === 0
    const index = cursor && cursor.section === section ? Math.min(cursor.index, questions.length - 1) : 0
    const question = questions[index]
    const answeredCount = questions.filter((item) => item.selected_option != null).length
    const sectionIndex = mockSections.indexOf(section)
    function goTo(index) {
      setCursor({ section, index })
      window.requestAnimationFrame(() => prompt.current?.focus())
    }

    content = <>
      {isOngoing && <div className={styles.sessionBar}>
        <div>
          <small>{sectionIndex === -1 ? 'Luyện không giới hạn thời gian' : 'Phần ' + (sectionIndex + 1) + ' / ' + mockSections.length}</small>
          <strong>{examSections[section]}</strong>
        </div>
        {timer !== null && <span className={styles.timer} aria-label="Thời gian còn lại" role="timer">{formatTimer(timer)}</span>}
      </div>}
      {model.message && <p role="status">{model.message}</p>}
      {isOngoing ? <div className={styles.overview}>
        {question ? <ExamQuestion question={question} number={index + 1} total={questions.length}
          locked={locked} onSelect={model.save} prompt={prompt}>
          <div className={styles.questionActions}>
            <Button variant="secondary" disabled={busy || index === 0} onClick={() => goTo(index - 1)}>Câu trước</Button>
            <Button variant="secondary" disabled={busy || index === questions.length - 1} onClick={() => goTo(index + 1)}>Câu tiếp</Button>
          </div>
        </ExamQuestion> : <AsyncState state="empty" title="Phần này chưa có câu hỏi" />}
        <aside className={styles.panel + ' ' + styles.attemptSidebar} aria-label="Tiến độ làm đề">
          <h2>Tiến độ làm đề</h2>
          <p role="status">Đã trả lời {answeredCount} / {questions.length} câu trong phần này</p>
          {sectionIndex !== -1 && <ol className={styles.partList} aria-label="Các phần của đề">
            {mockSections.map((part, partIndex) => <li key={part} aria-current={partIndex === sectionIndex ? 'step' : undefined}>
              {partIndex + 1}. {examSections[part]}
              {partIndex !== sectionIndex && (partIndex < sectionIndex ? ' · Đã khóa' : ' · Chưa mở')}
            </li>)}
          </ol>}
          <div className={styles.questionNumbers} aria-label="Chuyển câu">
            {questions.map((item, itemIndex) => <Button key={item.id} variant={itemIndex === index ? 'primary' : 'secondary'}
              className={item.selected_option != null ? styles.answered : undefined}
              aria-current={itemIndex === index ? 'step' : undefined} disabled={busy}
              aria-label={'Câu ' + (itemIndex + 1) + (item.selected_option != null ? ', đã trả lời' : '')}
              onClick={() => goTo(itemIndex)}>{itemIndex + 1}</Button>)}
          </div>
          <p className={styles.detail}>{sectionIndex !== -1
            ? 'Đồng hồ vẫn chạy khi bạn rời trang. Phần đã nộp sẽ đóng.'
            : 'Lựa chọn đầu tiên của mỗi câu được tính vào kết quả.'}</p>
          <div className={styles.attemptActions}>
            <Button disabled={locked} onClick={() => setConfirmation({ type: 'submit', section })}>
              {section === 'PRACTICE' || section === 'LISTENING' ? 'Nộp bài' : 'Nộp phần và tiếp tục'}
            </Button>
            <Button variant="text" disabled={busy} onClick={() => setConfirmation({ type: 'abandon', section })}>Bỏ lượt</Button>
          </div>
        </aside>
      </div> : <>
        {state.result && <Result result={state.result} xp={attempt.xp_awarded} />}
        {attempt.status === 'ABANDONED' && <p>Lượt này đã kết thúc và không tính điểm.</p>}
        <section className={styles.shell} aria-label="Xem lại câu hỏi">
          {/* Báo lỗi chỉ ở phần xem lại, để không làm người học rời trang khi đồng hồ đang chạy */}
          <p><a href={reportHref(href, 'exam', attempt.exam_id, attempt.exam_title)}>Báo lỗi đề này</a></p>
          {questions.map((item, itemIndex) => <ExamQuestion key={item.id} question={item}
            number={itemIndex + 1} total={questions.length} locked>
            <a href={reportHref(href, 'question', item.id, `${attempt.exam_title} · câu ${itemIndex + 1}`)}>Báo lỗi câu này</a>
          </ExamQuestion>)}
        </section>
      </>}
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
    <div className={styles.shell + ' ' + styles.attemptPage}>
      <header className={styles.titleRow}>
        <div>
          <h1>{state?.attempt.exam_title ?? 'Làm đề JLPT'}</h1>
          {state && <div className={styles.row}>
            <Badge>{state.attempt.level} · {examModes[state.attempt.mode]}</Badge>
            {state.attempt.status !== 'IN_PROGRESS' && <Badge>{examStates[state.attempt.status]}</Badge>}
          </div>}
        </div>
        <a className={styles.secondaryLink} href={href('exams', 'history')}>Về lịch sử làm đề</a>
      </header>
      {content}
    </div>
  )
}

function ExamQuestion({ question, number, total, locked, onSelect, prompt, children }) {
  const review = question.feedback
  return (
    <article className={styles.panel + ' ' + styles.questionPanel}>
      <p className={styles.detail}>Câu {number} / {total}{!prompt && ' · ' + examSections[question.section]}</p>
      {question.group && <div className={styles.passage}>
        {question.group.passage && <p><Furigana text={question.group.passage} /></p>}
        <ExamMedia audioKey={question.group.audio_key} imageKey={question.group.image_key} />
      </div>}
      <h2 className={styles.questionPrompt} ref={prompt} tabIndex={prompt ? -1 : undefined}><Furigana text={question.prompt} /></h2>
      <ExamMedia audioKey={question.audio_key} imageKey={question.image_key} />
      <fieldset disabled={locked || Boolean(review)} className={styles.choices}>
        <legend>{question.type === 'STAR_ORDER' ? 'Chọn thành phần ở vị trí ★' : 'Chọn một phương án'}</legend>
        {question.options.map((option) => <label className={styles.radio} key={option.option_no}>
          <input type="radio" name={'question-' + question.id} value={option.option_no}
            checked={question.selected_option === option.option_no}
            onChange={() => onSelect(question.id, option.option_no)} />
          <Furigana text={option.content} />
        </label>)}
      </fieldset>
      {review && <div className={styles.passage}>
        {review.correct_option && <p>Đáp án đúng: phương án {review.correct_option}.</p>}
        {review.explanation && <p><Furigana text={review.explanation} /></p>}
      </div>}
      {children}
    </article>
  )
}

function Result({ result, xp }) {
  return <section className={styles.panel}>
    <div className={styles.titleRow}>
      <h2>Kết quả</h2>
      {result.is_passed !== null && <Badge tone={result.is_passed ? 'success' : 'danger'}>{result.is_passed ? 'Đỗ' : 'Trượt'}{result.is_provisional ? ' dự kiến' : ''}</Badge>}
    </div>
    <dl className={styles.metrics}>
      <div><dt>Tổng điểm</dt><dd>{result.total_score ?? '—'}/180</dd></div>
      <div><dt>Kiến thức và đọc hiểu</dt><dd>{result.language_score ?? '—'}/120</dd></div>
      <div><dt>Nghe</dt><dd>{result.listening_score ?? '—'}/60</dd></div>
      <div><dt>Điểm kinh nghiệm</dt><dd>+{xp} XP</dd></div>
    </dl>
    <p className={styles.detail}>Điểm luyện tập · Không phải kết quả JLPT chính thức.</p>
  </section>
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
