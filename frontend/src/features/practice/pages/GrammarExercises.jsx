import { AsyncState, Button } from '../../../shared/ui/index.js'
import { reportHref } from '../../dictionary/index.js'
import { LearningText } from '../components/LearningText.jsx'
import { useGrammarExercises } from '../model/useGrammarExercises.js'
import styles from '../Practice.module.css'

const questionLabels = { SINGLE_CHOICE: 'Chọn một đáp án', STAR_ORDER: 'Chọn thành phần ở vị trí ★' }

export function GrammarExercises({ id, version, reload, href, onSubmitted, showFurigana }) {
  const model = useGrammarExercises(id, version, onSubmitted)
  const { loaded, result, submitError, busy, submission } = model
  const currentError = loaded?.error ?? submitError
  const needsRefresh = currentError?.status === 404 || currentError?.status === 409 ||
    currentError?.error_code === 'GRAMMAR_VERSION_CHANGED'
  const denied = [401, 403].includes(currentError?.status)

  return <section className={styles.panel} aria-label="Bài tập ngữ pháp">
    <h2>Bài tập</h2>
    {!loaded && <AsyncState state="loading" title="Đang tải bài tập…" />}
    {loaded?.error && <AsyncState state="error" title="Không thể tải bài tập" description={loaded.error.message}
      action={loaded.error.status === 401
        ? <a href={href('account', 'login', 'guest')}>Đăng nhập</a>
        : loaded.error.status !== 403 && <Button variant="secondary" onClick={needsRefresh ? reload : model.retry}>
          {needsRefresh ? 'Tải lại bài học' : 'Thử lại'}
        </Button>} />}
    {loaded?.data?.questions.length === 0 && <AsyncState state="empty" title="Điểm này chưa có bài tập" />}
    {loaded?.data?.questions.length > 0 && <form className={styles.form} onSubmit={model.submit} onReset={model.reset}>
      {loaded.data.questions.map((question, index) => {
        const correction = result?.corrections.find((item) => item.question_id === question.id)
        return <fieldset className={styles.answer} key={question.id}>
          <legend>Câu {index + 1} · {questionLabels[question.type]}</legend>
          <p><LearningText text={question.prompt} showFurigana={showFurigana} /></p>
          {question.options.map((option) => <label key={option.option_no}>
            <input type="radio" name={question.id} value={option.option_no} required disabled={Boolean(submission)} />{' '}
            <LearningText text={option.content} showFurigana={showFurigana} />
            {correction?.correct_option_no === option.option_no && <strong> · Đúng</strong>}
          </label>)}
          {correction?.explanation && <p>{correction.explanation}</p>}
          {/* Chỉ hiện sau khi nộp: rời trang lúc đang làm sẽ mất các đáp án đã chọn */}
          {result && <a href={reportHref(href, 'question', question.id, `Bài tập ngữ pháp · câu ${index + 1}`)}>Báo lỗi câu này</a>}
        </fieldset>
      })}
      {submitError && <p role="alert">{submitError.message}</p>}
      {result && <p role="status">
        {result.passed ? 'Lượt này đạt.' : 'Lượt này chưa đạt.'} Mức thuộc {result.mastery_level}/5 · +{result.xp_awarded} XP
        {result.due_on && <> · Hạn ôn <time dateTime={result.due_on}>{result.due_on.split('-').reverse().join('/')}</time></>}
      </p>}
      <div className={styles.row}>
        {!result && !needsRefresh && !denied && <Button type="submit" disabled={busy}>
          {busy ? 'Đang nộp…' : submitError ? 'Thử nộp lại' : 'Nộp bài'}
        </Button>}
        {needsRefresh && <Button variant="secondary" type="button" onClick={reload}>Tải lại bài học</Button>}
        {submitError?.status === 401 && <a href={href('account', 'login', 'guest')}>Đăng nhập</a>}
        {(result || submitError && !needsRefresh && !denied) &&
          <Button variant="secondary" type="reset">Làm lượt mới</Button>}
      </div>
    </form>}
  </section>
}
