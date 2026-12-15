import { useState } from 'react'
import { AsyncState, Badge, Button, Select } from '../../../shared/ui/index.js'
import { AudioCue } from '../components/AudioCue.jsx'
import { LearningText } from '../components/LearningText.jsx'
import { useLearningSettings } from '../model/useLearningSettings.js'
import { languages, itemKey } from '../model/library.js'
import { dueItems, levelProgress, shiftDay, localDay, summarizeProgress } from '../model/progress.js'
import { pickMode, quizModes } from '../model/quiz.js'
import { strokeReference, usePracticePage } from '../model/usePracticePage.js'
import { PublicKanaPage } from './PublicKanaPage.jsx'
import { PublishedGrammarPage } from './PublishedGrammarPage.jsx'
import { StudyProgressPage } from './StudyProgressPage.jsx'
import { KanaQuizPage } from './KanaQuizPage.jsx'
import { MouseWritingPage } from './MouseWritingPage.jsx'
import styles from '../Practice.module.css'

const titles = {kana:'Bảng kana',writing:'Luyện viết',quiz:'Quiz nhận diện',review:'Ôn hôm nay',grammar:'Học ngữ pháp',progress:'Tiến độ học',pronunciation:'Hướng dẫn phát âm',game:'Trò chơi kana'}
const kindName = {kana:'Kana',kanji:'Kanji',word:'Từ vựng',grammar:'Ngữ pháp'}

function Level({model}) {
  return <Select label="Cấp độ" value={model.level} onChange={model.changeLevel}><option>N5</option><option>N4</option></Select>
}
function Script({model}) {
  return <Select label="Bảng chữ" value={model.script} onChange={model.changeScript}><option value="hiragana">Hiragana</option><option value="katakana">Katakana</option></Select>
}

function WritingPage({model, assignment, href, settings}) {
  const [gridMode, setGridMode] = useState(settings.writing_grid)
  const [soundEnabled, setSoundEnabled] = useState(settings.sound_enabled)
  const guide = strokeReference(model.glyph)
  const showGuide = guide && (model.writingMode === 'trace' || model.rejected >= 3)
  return <section className={styles.panel}>
    <section aria-label="Phạm vi khung luyện viết" role="note" className={styles.stackSmall}>
      <strong>Luyện viết thử</strong>
      <span className={styles.muted}>Phần chấm và lưu lượt viết chính thức chưa khả dụng. Lượt thử ở đây không cập nhật tiến độ tài khoản.</span>
    </section>
    {assignment ? <p>Bài giao: <strong>{assignment.title}</strong> · Hoàn thành {model.doneItems.length}/{model.assignedTargets.length} chữ</p> : <div className={styles.grid}>
      <Select label="Loại chữ" value={model.writingKind} onChange={model.changeWritingKind}>
        <option value="kana">Kana</option><option value="kanji">Kanji</option><option value="word">Viết cả từ</option>
      </Select>
      {model.writingKind === 'kana' ? <Script model={model} /> : <Level model={model} />}
    </div>}
    <div className={styles.grid}>
      <Select label="Chữ cần viết" value={model.selectedWriting?.id ?? ''} onChange={(event) => model.chooseItem(event.target.value)}>{model.writingChoices.map((item) => <option key={item.id} value={item.id}>{item.glyph} {model.doneItems.includes(item.id) ? '✓' : ''}</option>)}</Select>
      <Select label="Chế độ viết" value={model.writingMode} onChange={model.changeWritingMode}>
        {!model.assignedTargets.length && <option value="trace">Tô</option>}<option value="recall">Nhớ viết</option><option value="challenge">Thử thách · 30 giây</option><option value="listen">Nghe rồi viết</option>
      </Select>
    </div>
    <fieldset className={styles.choiceGroup} aria-label="Cài đặt khung luyện viết">
      <legend>Cài đặt khung</legend>
      <label><input type="radio" name="writing-grid" value="CROSS" checked={gridMode === 'CROSS'}
        onChange={() => setGridMode('CROSS')} /> Có đường chữ thập</label>
      <label><input type="radio" name="writing-grid" value="PLAIN" checked={gridMode === 'PLAIN'}
        onChange={() => setGridMode('PLAIN')} /> Lưới trống</label>
      <label><input type="checkbox" checked={soundEnabled} onChange={(event) => setSoundEnabled(event.target.checked)} /> Bật âm thanh</label>
      <span className={styles.muted}>Thay đổi lưới và âm thanh tại đây chỉ áp dụng cho lượt thử hiện tại, không lưu vào tài khoản.</span>
    </fieldset>
    <div className={styles.writingPrompt}>
      {model.writingMode === 'listen' && soundEnabled ? <AudioCue item={{ glyph:model.glyph, kind:model.selectedWriting?.kind }} /> :
        model.writingMode === 'listen' ? <p role="status">Âm thanh đang tắt trong khung preview.</p> :
        <span className={styles.glyph} lang="ja">{model.glyph}</span>}
      <p className={styles.muted}>Bản mẫu ghi đường bút và báo nét quá ngắn. Điểm chấm nét theo mẫu chuẩn sẽ được nối sau.</p>
    </div>
    <div className={styles.board}>
      {showGuide && <img src={guide} className={styles.guide} alt="" />}
      <svg viewBox="0 0 100 100" role="img" aria-label="Ô viết bằng chuột" onPointerDown={model.pointerStart} onPointerMove={model.pointerMove} onPointerUp={model.pointerEnd} onPointerCancel={model.pointerEnd}>
        {gridMode === 'CROSS' && <path d="M0 50H100M50 0V100" className={styles.boardLine} />}
        {model.paths.map((line,index) => <polyline key={index} points={line.map(([x,y]) => x + ',' + y).join(' ')} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />)}
      </svg>
    </div>
    <div className={styles.row} aria-label="Trạng thái lượt viết">
      <Badge>Nét đã ghi: {model.paths.length}</Badge>
      <Badge>Nét lỗi: {model.rejected}</Badge>
      {showGuide && <Badge tone="warning">Đang hiện gợi ý nét</Badge>}
    </div>
    <p role="status" className={styles.writingPrompt}>{model.message || 'Viết từng nét trong ô.'} Nét quá ngắn: {model.rejected}.</p>
    <div className={styles.writingActions}><Button variant="secondary" onClick={model.clearWriting}>Xóa nét và thử lại</Button><Button onClick={model.finishWriting}>Hoàn tất lượt viết</Button>
      <a className={styles.links} href={href('practice','kana')}>Về bảng chữ</a></div>
  </section>
}
function QuizPage({model, game, settings}) {
  const attempt = model.quiz
  const current = attempt?.questions[attempt.index]
  if (!attempt) return <section className={styles.panel}>
    {!game && <div className={styles.grid}><Select label="Kiểu câu" value={model.mode} onChange={model.changeMode}>
      {quizModes.map(({id,label}) => <option key={id} value={id}>{label}</option>)}
    </Select><Script model={model} /><Level model={model} />
      <Select label="Số câu" value={model.count} onChange={model.changeCount}><option>5</option><option>10</option><option>20</option></Select></div>}
    <div><Button onClick={() => model.beginQuiz(game)}>{game ? 'Chơi 5 câu kana' : 'Bắt đầu quiz'}</Button></div>
  </section>
  if (!current) return <section className={styles.panel}><h2>{attempt.questions.length ? 'Kết quả':'Chưa đủ câu hỏi mẫu'}</h2>
    <p>Đúng {attempt.correct}/{attempt.questions.length} câu.</p><div><Button onClick={model.exitQuiz}>Chọn bài khác</Button></div>
  </section>
  return <section className={styles.panel}>
    <Badge>Câu {attempt.index+1}/{attempt.questions.length}</Badge>
    <h2 lang={current.japanesePrompt ? 'ja' : undefined}>{current.prompt}</h2>
    {current.audio && <AudioCue key={attempt.index} item={current.item} enabled={settings.sound_enabled} />}
    <div className={styles.answer}>{current.options.map((option) => <Button key={option} variant="secondary" onClick={() => model.answerQuiz(option)} disabled={attempt.picked != null}><span lang={current.japaneseOptions ? 'ja' : undefined}>{option}</span></Button>)}</div>
    {attempt.picked != null && <><p role="status">{attempt.picked === current.answer ? 'Đúng.' : 'Sai.'} Đáp án: <span lang={current.japaneseOptions ? 'ja' : undefined}>{current.answer}</span></p><div><Button onClick={model.nextQuiz}>{attempt.index+1 === attempt.questions.length ? 'Xem kết quả' : 'Câu tiếp theo'}</Button></div></>}
    <div><Button variant="text" onClick={model.exitQuiz}>Thoát lượt quiz</Button></div>
  </section>
}
function GrammarPage({model,assignment,settings}) {
  const item = model.selectedGrammar
  return <section className={styles.panel}>
    {assignment ? <p>Bài giao: {assignment.title} · Hoàn thành {model.doneItems.length}/{model.assignedTargets.length} điểm ngữ pháp</p> : <div className={styles.grid}>
      <Level model={model}/><Select label="Lọc bài" value={model.grammarFilter} onChange={model.changeGrammarFilter}><option value="all">Tất cả</option><option value="due">Đến hạn</option><option value="mastered">Đã thuộc</option></Select>
    </div>}
    {model.grammarPool.length ? <>
      <Select label="Bài ngữ pháp" value={item.id} onChange={(e) => model.chooseItem(e.target.value)}>
        {model.grammarPool.map(({id,title}) => <option key={id} value={id}>{title}</option>)}
      </Select>
      <h2><span lang="ja">{item.glyph}</span> · {item.title}</h2>
      <p>{item.description}</p><p><LearningText text={'{' + item.example[0] + '|' + item.example[1] + '}' + item.example[2]}
        showFurigana={settings.show_furigana} /></p><p>{item.translation}</p>
      <form className={styles.form} onSubmit={model.submitGrammar}>
        <h3>Chọn đáp án</h3><p lang="ja">{item.choice.prompt}</p>
        <Select label="Trợ từ hoặc cách chia" value={model.choice} onChange={(e) => model.chooseAnswer(e.target.value)} required>
          <option value="">Chọn đáp án</option>{item.choice.options.map((part) => <option lang="ja" key={part}>{part}</option>)}
        </Select>
        <h3>Sắp xếp câu</h3><div className={styles.row}>
          {[...item.order].reverse().map((part,index) => <Button key={index} variant="secondary" disabled={model.order.filter((value) => value === part).length > item.order.slice(0,item.order.length-index-1).filter((value) => value === part).length} onClick={() => model.addWord(part)}><span lang="ja">{part}</span></Button>)}
          <Button variant="text" onClick={model.clearOrder}>Xóa thứ tự</Button>
        </div>
        <p lang="ja" aria-live="polite">{model.order.join(' ') || '—'}</p>
        <div><Button type="submit">Nộp bài tập mẫu</Button></div>
      </form>
      <p role="status">{model.message}</p>
    </> : <AsyncState state="empty" title="Không có bài phù hợp" />}
  </section>
}
function ReviewPage({model,href}) {
  const due = dueItems(model.data)
  return <section className={styles.panel}><h2>{due.length} mục đến hạn</h2>
    {!due.length && <AsyncState state="empty" title="Hôm nay bạn đã ôn hết" action={<a href={href('practice','quiz')}>Luyện thêm</a>} />}
    <ul className={styles.list}>{due.map((item) => <li key={itemKey(item)} className={styles.reviewItem}>
      <span lang="ja">{item.glyph}</span><Badge>{kindName[item.kind]}</Badge>
      <a className={styles.links} href={href('practice',item.kind === 'grammar' ? 'grammar':'quiz') + '?' + new URLSearchParams({item:item.id,mode:pickMode(item),script:item.script ?? 'hiragana'})}>Ôn mục này</a>
    </li>)}</ul>
  </section>
}
function ProgressPage({model,href}) {
  const summary = summarizeProgress(model.data)
  return <>
    <div className={styles.grid}>
      <section className={styles.panel}><h2>Hôm nay</h2><p>Streak: {summary.current} ngày · Kỷ lục: {summary.best}</p><p>{summary.daily}/10 mục mẫu · {dueItems(model.data).length} đến hạn</p><a href={href('practice','review')}>Ôn hôm nay</a></section>
      <section className={styles.panel}><h2>Mức thuộc theo cấp</h2>{['N5','N4'].map((level) => {const progress=levelProgress(model.data,level);return <p key={level}>{level}: {progress.percent}% ({progress.mastered}/{progress.total} mục)</p>})}
        <p>{model.data.xp} XP mẫu · Cấp {summary.level}</p><a href={href('classes','assignments','learner')}>Xem bài giao</a>
      </section>
    </div>
    <section className={styles.panel}><h2>Hoạt động gần đây</h2>
      {[7,30,90].map((period) => {
        const entries=Object.entries(model.data.days).filter(([date])=>date>=shiftDay(localDay(),1-period))
        return <p key={period}>{period} ngày · {entries.reduce((sum,[,entry])=>sum+entry.total,0)} lượt · {entries.reduce((sum,[,entry])=>sum+entry.mastered,0)} mục mới thuộc</p>
      })}
    </section>
  </>
}
function Pronunciation({settings}) {
  return <div className={styles.grid}>{languages.map((item) => <section className={styles.panel} key={item.id}>
    <h2>{item.title}</h2><p>{item.detail}</p>
    {item.examples.map((entry) => <div key={entry.glyph}><p><span lang="ja">{entry.glyph}</span> · {entry.meaning}</p><AudioCue item={{ ...entry, kind:'word' }} enabled={settings.sound_enabled} /></div>)}
  </section>)}</div>
}

const pages = { writing:WritingPage, quiz:QuizPage, review:ReviewPage, grammar:GrammarPage, progress:ProgressPage, pronunciation:Pronunciation, game:QuizPage }
export function PracticeFlowPage(props) {
  if (['review', 'progress'].includes(props.screen) && !props.assignment) {
    return <StudyProgressPage key={props.screen} screen={props.screen} href={props.href} />
  }
  return <ConfiguredPractice {...props} />
}

function ConfiguredPractice(props) {
  const preferences = useLearningSettings(props.role === 'learner' || props.role === 'teacher')
  if (!preferences.data) {
    const error = preferences.error
    return <div className={styles.flow}>
      <h1>{titles[props.screen] ?? 'Học và luyện tập'}</h1>
      <AsyncState state={preferences.loading ? 'loading' : [401, 403].includes(error?.status) ? 'forbidden' : 'error'}
        title={preferences.loading ? 'Đang tải cài đặt học…' : 'Không thể tải cài đặt học'} description={error?.message}
        action={error?.status === 401 ? <a href={props.href('account', 'login', 'guest')}>Đăng nhập</a> :
          error && error.status !== 403 && <Button variant="secondary" onClick={preferences.retry}>Thử lại cài đặt học</Button>} />
      <a href={props.href()}>Về trang vai trò</a>
    </div>
  }
  return <PracticeContent {...props} settings={preferences.data} />
}

function PracticeContent(props) {
  if (props.screen === 'game' && !props.assignment) return <KanaQuizPage key="kana-game" href={props.href} settings={props.settings} game />
  if (props.screen === 'writing' && !props.assignment && !new URLSearchParams(globalThis.location.search).has('preview')) {
    return <MouseWritingPage {...props} />
  }
  if (!props.screen || props.screen === 'kana') return <PublicKanaPage {...props} />
  if (props.screen === 'grammar' && !props.assignment) return <PublishedGrammarPage href={props.href} settings={props.settings} />
  if (props.screen === 'quiz' && !props.assignment && !new URLSearchParams(globalThis.location.search).has('preview')) {
    return <KanaQuizPage href={props.href} settings={props.settings} />
  }
  return <DemoPracticePage {...props} />
}

function DemoPracticePage({ role, screen, href, assignment, onStart, onComplete, assignmentReturnHref, settings }) {
  const model = usePracticePage({role,assignment,onStart,onComplete})
  const Page = pages[screen]
  return <div className={styles.flow}>
    <header className={styles.heading}><h1>{titles[screen] ?? 'Học và luyện tập'}</h1><p className={styles.muted}>Nội dung và tiến độ mẫu trên trình duyệt.</p></header>
    {assignmentReturnHref && <a className={styles.links} href={assignmentReturnHref}>Về bài được giao</a>}
    {Page ? <Page model={model} href={href} assignment={assignment} game={screen === 'game'} settings={settings} /> : <AsyncState state="empty" title="Không tìm thấy mục học" />}
  </div>
}
