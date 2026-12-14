import { useState } from 'react'
import { AsyncState, Badge, Button, Select } from '../../../shared/ui/index.js'
import { AudioCue } from '../components/AudioCue.jsx'
import { useKanaQuiz, vocabularyModes } from '../model/useKanaQuiz.js'
import { resolveQuizSettings } from '../model/quizSettings.js'
import styles from '../Practice.module.css'

function QuizSettings({ model, href, vocabulary, level, mode }) {
  return <section className={styles.panel}>
    <h2>Bạn muốn ôn gì?</h2>
    <form className={styles.form} onSubmit={model.start}>
      <div className={styles.grid}>
        {vocabulary ? <Select name="level" label="Cấp JLPT" defaultValue={level}><option>N5</option><option>N4</option></Select>
          : <Select name="script" label="Bảng chữ"><option value="HIRAGANA">Hiragana</option><option value="KATAKANA">Katakana</option></Select>}
        <Select name="mode" label="Kiểu câu" defaultValue={mode}>{vocabulary
          ? vocabularyModes.map(([id, label]) => <option value={id} key={id}>{label}</option>)
          : <><option value="READ">Xem Kana, chọn romaji</option><option value="LISTEN">Nghe, chọn Kana</option></>}</Select>
      </div>
      <fieldset className={styles.choiceGroup}>
        <legend>Số câu</legend>
        {['5', '10', '20'].map((count) => <label key={count}>
          <input type="radio" name="count" value={count} defaultChecked={count === '5'} />{count}
        </label>)}
      </fieldset>
      <div><Button disabled={model.pending} type="submit">Bắt đầu quiz</Button></div>
    </form>
    <a className={styles.secondaryLink} href={href('practice', 'quiz') + (vocabulary ? '' : '?type=vocabulary')}>
      {vocabulary ? 'Mở quiz Kana' : 'Mở quiz kanji và từ vựng'}</a>
  </section>
}

function Question({ model, vocabulary }) {
  const { question, index, questions, grade } = model
  return <section className={styles.panel}>
    <Badge>Câu {index + 1}/{questions.length}</Badge>
    {question.prompt ? <h2 lang={model.mode === 'MEANING_WORD' ? 'vi' : 'ja'}>{question.prompt}</h2>
      : <AudioCue key={index} item={{ kind: vocabulary ? 'word' : 'kana', glyph: question.audio_glyph,
        speechText: question.audio_reading }} />}
    <div className={styles.answer}>{question.options.map((option, i) => (
      <Button key={option} variant="secondary" lang={question.audio_glyph || ['WORD_READING', 'MEANING_WORD'].includes(model.mode) ? 'ja' : undefined}
        className={grade?.correct_index === i ? styles.correctAnswer : undefined}
        disabled={model.pending || grade != null} onClick={() => model.answer(i)}>{option}</Button>
    ))}</div>
    {grade && <>
      <p role="status">{grade.passed ? 'Đúng' : 'Sai'}. Đáp án <strong>{question.options[grade.correct_index]}</strong>.</p>
      <div><Button onClick={model.next}>{index + 1 === questions.length ? 'Xem kết quả' : 'Câu tiếp theo'}</Button></div>
    </>}
    <div><Button variant="text" disabled={model.pending} onClick={model.reset}>Thoát lượt quiz</Button></div>
  </section>
}

export function KanaQuizPage({ href }) {
  const [settings] = useState(() => resolveQuizSettings(globalThis.location.search))
  const vocabulary = settings.kind === 'vocabulary'
  const model = useKanaQuiz(settings.kind)
  return <div className={styles.flow}>
    <header className={styles.heading}>
      <h1>{model.question ? (vocabulary ? 'Quiz Kanji và từ vựng' : 'Quiz Kana') : 'Một lượt Quiz nhỏ'}</h1>
      {!model.questions && <p className={styles.muted}>Mỗi câu có một đáp án đúng. Chọn bảng chữ hoặc nội dung bạn muốn ôn.</p>}
    </header>
    {model.error?.status === 401 && <AsyncState state="forbidden" title="Đăng nhập để lưu lượt luyện"
      action={<a href={href('account', 'login', 'guest')}>Đăng nhập</a>} />}
    {model.error && model.error.status !== 401 && <p role="alert">{model.error.message}</p>}
    {model.question ? <Question model={model} vocabulary={vocabulary} /> : model.questions ? <section className={styles.panel}>
      <h2>Kết quả</h2><p>Đúng {model.score}/{model.questions.length} câu · +{model.xp} XP</p>
      <div className={styles.row}>
        <Button onClick={model.reset}>Làm bài khác</Button><a href={href('practice', 'progress')}>Mở tiến độ học</a>
      </div>
    </section> : <QuizSettings model={model} href={href} vocabulary={vocabulary}
      level={settings.level} mode={settings.mode} />}
  </div>
}
