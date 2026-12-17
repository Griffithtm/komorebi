import { useState } from 'react'
import { dictionaryMedia } from '../../dictionary/index.js'
import { AsyncState, Badge, Button, ButtonLink, Select } from '../../../shared/ui/index.js'
import { AudioCue } from '../components/AudioCue.jsx'
import { useKanaQuiz, vocabularyModes } from '../model/useKanaQuiz.js'
import { resolveQuizSettings } from '../model/quizSettings.js'
import { quizDraftKey } from '../model/quizDraft.js'
import styles from '../Practice.module.css'

function QuizSettings({ model, href, vocabulary, level, mode, script, itemId, game }) {
  const [target, setTarget] = useState(itemId)
  return <section className={styles.panel}>
    <h2>{game ? 'Một vòng nhanh: nhận diện 5 chữ Kana' : 'Bạn muốn ôn gì?'}</h2>
    <form className={styles.form} onSubmit={model.start} onChange={(event) => {
      if (['script', 'level', 'mode'].includes(event.target.name)) setTarget(undefined)
    }}>
      {target && <><input type="hidden" name="item_id" value={target} />
        <p>Mục vừa chọn sẽ được hỏi đầu tiên. Đổi phạm vi hoặc kiểu câu sẽ chuyển sang quiz thông thường.</p></>}
      <div className={styles.grid}>
        {vocabulary ? <Select name="level" label="Cấp JLPT" defaultValue={level}><option>N5</option><option>N4</option></Select>
          : <Select name="script" label="Bảng chữ" defaultValue={script ?? 'HIRAGANA'}><option value="HIRAGANA">Hiragana</option><option value="KATAKANA">Katakana</option></Select>}
        {game ? <input type="hidden" name="mode" value="READ" /> : <Select name="mode" label="Kiểu câu" defaultValue={mode}>{vocabulary
          ? vocabularyModes.filter(([id]) => ['KANJI_MEANING', 'WORD_READING'].includes(mode) === ['KANJI_MEANING', 'WORD_READING'].includes(id)).map(([id, label]) => <option value={id} key={id}>{label}</option>)
          : <><option value="READ">Xem Kana, chọn romaji</option><option value="LISTEN">Nghe, chọn Kana</option></>}</Select>}
      </div>
      <fieldset className={styles.choiceGroup}>
        <legend>Số câu</legend>
        {(game ? ['5'] : ['5', '10', '20']).map((count) => <label key={count}>
          <input type="radio" name="count" value={count} defaultChecked={count === '5'} />{count}
        </label>)}
      </fieldset>
      <div><Button disabled={model.pending} type="submit">{game ? 'Chơi 5 câu Kana' : 'Bắt đầu quiz'}</Button></div>
    </form>
    <a className={styles.secondaryLink} href={vocabulary ? href('practice', 'quiz') + '?type=kana' : href('practice', 'quiz') + '?type=vocabulary'}>
      {vocabulary ? 'Mở quiz Kana' : 'Mở quiz kanji và từ vựng'}</a>
  </section>
}

function Question({ model, vocabulary }) {
  const { question, index, questions, grade } = model
  return <section className={styles.panel}>
    <Badge>Câu {index + 1}/{questions.length}</Badge>
    {question.prompt ? <h2 lang={model.mode === 'MEANING_WORD' ? 'vi' : 'ja'}>{question.prompt}</h2>
      : <AudioCue key={index} item={{ kind: vocabulary ? 'word' : 'kana', glyph: question.audio_glyph,
        speechText: question.audio_reading }} remoteOnly={vocabulary}
        audioUrl={vocabulary ? dictionaryMedia(question.audio_key) : undefined} />}
    <div className={styles.answer}>{question.options.map((option, i) => (
      <Button key={option} variant="secondary" lang={question.audio_glyph || ['WORD_READING', 'MEANING_WORD'].includes(model.mode) ? 'ja' : undefined}
        className={grade?.correct_index === i ? styles.correctAnswer : undefined}
        disabled={model.pending || grade != null || model.error != null}
        onClick={() => model.answer(i)}>{option}</Button>
    ))}</div>
    {grade && <>
      {model.selectedOption !== null && <p>Bạn đã chọn: {question.options[model.selectedOption]}</p>}
      <p role="status">{grade.passed ? 'Đúng' : 'Sai'}. Đáp án <strong>{question.options[grade.correct_index]}</strong>.</p>
      <div><Button onClick={model.next}>{index + 1 === questions.length ? 'Xem kết quả' : 'Câu tiếp theo'}</Button></div>
    </>}
    <div><Button variant="text" disabled={model.pending} onClick={model.reset}>Thoát lượt quiz</Button></div>
  </section>
}

function QuizError({ error, model, href }) {
  if (!error) return null
  const invalidTicket = error.status === 400 && error.error_code === 'INVALID_KANA_QUIZ'
  const unavailable = error.status === 409
  const canRetry = ![400, 401, 403, 409].includes(error.status)

  if (error.status === 401) return <AsyncState state="forbidden" title="Đăng nhập để tiếp tục quiz"
    description="Phiên đăng nhập đã hết hạn hoặc không còn hợp lệ. Đăng nhập lại trên cùng địa chỉ frontend rồi mở quiz. Vai trò Học viên trên thanh đầu trang không xác nhận phiên đăng nhập."
    action={<ButtonLink href={href('account', 'login', 'guest')}>Đăng nhập</ButtonLink>} />
  if (error.status === 403) return <div role="alert"><AsyncState state="forbidden" title="Bạn không có quyền tiếp tục quiz"
    description={error.message} action={<ButtonLink variant="secondary" href={href()}>Về trang vai trò</ButtonLink>} /></div>
  if (invalidTicket || unavailable) return <div role="alert"><AsyncState state="error"
    title={invalidTicket ? model.questions ? 'Mã câu hỏi không còn hợp lệ' : 'Cài đặt quiz không hợp lệ' : 'Quiz không còn đủ dữ liệu'}
    description={error.message} action={<Button onClick={model.reset}>Bắt đầu lại quiz</Button>} /></div>
  return <div role="alert">
    <p>{error.message}</p>
    {canRetry && <Button variant="secondary" onClick={model.retry}>
      {model.question ? 'Thử lại câu trả lời' : 'Thử lại quiz'}
    </Button>}
  </div>
}

export function KanaQuizPage({ href, settings, game = false }) {
  const [quizSettings] = useState(() => resolveQuizSettings(
    game ? '?type=kana&mode=READ' : globalThis.location.search || '?type=vocabulary', settings?.current_level))
  const vocabulary = quizSettings.kind === 'vocabulary'
  const model = useKanaQuiz(quizSettings.kind,
    quizDraftKey(settings?.user_id, quizSettings.kind, game, globalThis.location.search))
  return <div className={styles.flow}>
    <header className={styles.heading}>
      <h1>{game ? 'Trò chơi Kana · 5 câu' : model.question ? (vocabulary ? 'Quiz Kanji và từ vựng' : 'Quiz Kana') : 'Một lượt Quiz nhỏ'}</h1>
      {!model.questions && <p className={styles.muted}>{game ? 'Vòng nhanh cố định 5 câu nhận diện Kana, dùng chung cách chấm và XP của quiz.' : 'Mỗi câu có một đáp án đúng. Chọn bảng chữ hoặc nội dung bạn muốn ôn.'}</p>}
    </header>
    {!game && !model.questions && <nav className={styles.row} aria-label="Nội dung quiz">
      <ButtonLink href={href('practice', 'quiz') + '?type=kana'} variant={!vocabulary ? 'primary' : 'secondary'}
        aria-current={!vocabulary ? 'page' : undefined}>Kana · 2 kiểu câu</ButtonLink>
      <ButtonLink href={href('practice', 'quiz') + '?type=vocabulary&mode=KANJI_MEANING'}
        variant={vocabulary && ['KANJI_MEANING', 'WORD_READING'].includes(quizSettings.mode) ? 'primary' : 'secondary'}
        aria-current={vocabulary && ['KANJI_MEANING', 'WORD_READING'].includes(quizSettings.mode) ? 'page' : undefined}>Kanji · 2 kiểu câu</ButtonLink>
      <ButtonLink href={href('practice', 'quiz') + '?type=vocabulary&mode=WORD_MEANING'}
        variant={vocabulary && !['KANJI_MEANING', 'WORD_READING'].includes(quizSettings.mode) ? 'primary' : 'secondary'}
        aria-current={vocabulary && !['KANJI_MEANING', 'WORD_READING'].includes(quizSettings.mode) ? 'page' : undefined}>Từ vựng · 3 kiểu câu</ButtonLink>
    </nav>}
    <QuizError error={model.error} model={model} href={href} />
    {model.storageFailed && <p role="alert">Không thể lưu lượt quiz trong trình duyệt. Tải lại trang có thể làm mất lượt đang chơi.</p>}
    {model.questions && !model.restoring && <p className={styles.muted}>Lượt quiz được giữ khi tải lại trong tab này. Mã câu hỏi có hiệu lực 20 phút; điểm và XP do máy chủ xác nhận.</p>}
    {[401, 403].includes(model.error?.status) ? null : model.restoring ? <section className={styles.panel}>
      <p role="status">{model.pending ? 'Đang khôi phục lượt quiz…' : 'Lượt quiz đã lưu đang chờ khôi phục.'}</p>
      <Button variant="secondary" disabled={model.pending} onClick={model.reset}>Thoát lượt quiz đã lưu</Button>
    </section> : model.question && ![400, 409].includes(model.error?.status) ? <Question model={model} vocabulary={vocabulary} /> :
      model.questions && ![400, 401, 403, 409].includes(model.error?.status) ? <section className={styles.panel}>
      <h2>Kết quả</h2><p>Đúng {model.score}/{model.questions.length} câu · +{model.xp} XP</p>
      <div className={styles.row}>
        <Button onClick={model.reset}>Làm bài khác</Button>
        <ButtonLink variant="secondary" href={href('practice', 'progress')}>Mở tiến độ học</ButtonLink>
      </div>
    </section> : <QuizSettings model={model} href={href} vocabulary={vocabulary}
      level={quizSettings.level} mode={quizSettings.mode} script={quizSettings.script} itemId={quizSettings.itemId} game={game} />}
  </div>
}
