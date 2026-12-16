import { AsyncState, Badge, Button, Dialog, Select } from '../../../shared/ui/index.js'
import { assess, examQuestions, sections } from '../model/examStore.js'
import { useExams } from '../model/useExams.js'
import { PublishedExamCatalogPage } from './PublishedExamCatalogPage.jsx'
import { LiveExamAttemptPage } from './LiveExamAttemptPage.jsx'
import { LiveExamHistoryPage } from './LiveExamHistoryPage.jsx'
import { ContentModerationPage } from './ContentModerationPage.jsx'
import { AuthoringPages } from './AuthoringPages.jsx'
import styles from './ExamsFlowPage.module.css'

const headings = { catalog:'Kho đề JLPT',attempt:'Làm đề',history:'Lịch sử làm đề' }
function Levels({ preferred = 'N5', ...props }) {
  return <Select label="Cấp JLPT" defaultValue={props.value ? undefined : preferred} {...props}><option>N5</option><option>N4</option></Select>
}

function Catalog({ model, assignment, href }) {
  const { data, level, type, activeExam } = model
  const results = data.exams.filter((item)=>item.level===level&&(item.status==='PUBLISHED'||(assignment && item.id==='demo-'+level))&&(type==='all'||item.type===type))
  const selected = results.find(({id})=>id===activeExam?.id) ?? results[0]
  return <>
    <section className={styles.panel}>
      {assignment && <p>Bài giao: <strong>{assignment.title}</strong> · Chỉ lượt Thi thử được tính vào bài giao.</p>}
      <div className={styles.grid}><Levels value={level} onChange={model.selectLevel}/>
        <Select label="Loại đề" value={type} onChange={model.selectType}><option value="all">Tất cả</option><option value="short">Rút gọn</option><option value="full">Đầy đủ</option></Select></div>
      {!results.length && <AsyncState state="empty" title="Không có đề phù hợp" />}
      {selected && <>
        <Select label="Chọn đề" value={selected.id} onChange={(event)=>model.selectExam(event.target.value)}>
          {results.map(({id,title})=><option key={id} value={id}>{title}</option>)}
        </Select>
        <h2>{selected.title}</h2>
        <div className={styles.row}>{sections.map(({id,name})=><Badge key={id}>{name}: {examQuestions(data,selected).filter((item)=>item.section===id).length} câu</Badge>)}</div>
        {assignment?.kind==='generated' && <p>Bài sinh đề dùng bộ câu rút gọn mẫu theo cấp.</p>}
        <div className={styles.row}>
          {!assignment && <Button variant="secondary" onClick={()=>model.start(selected,'practice')}>Bắt đầu luyện</Button>}
          <Button onClick={()=>model.start(selected,'mock')}>Bắt đầu thi thử</Button>
        </div>
      </>}
      <a href={href('exams','history')} className={styles.link}>Xem và tiếp tục lượt đang làm</a>
    </section>
  </>
}
function Results({ attempt, href }) {
  const result=assess(attempt)
  return <section className={styles.panel}>
    <h2>Kết quả · {attempt.title}</h2><p>{result.score}/{result.total} câu đúng.</p>
    {attempt.mode==='mock' && <>
      <p><strong>{result.passed?'Đạt dự phóng':'Chưa đạt dự phóng'}</strong> · {result.language+result.heard}/180</p>
      <p>Kiến thức và đọc hiểu: {result.language}/120 · Nghe: {result.heard}/60</p>
      <p>Điểm luyện tập theo đề mẫu. Đây không phải kết quả JLPT chính thức.</p>
    </>}
    {attempt.questions.map((question,index)=><details className={styles.entry} key={question.id}>
      <summary>Câu {index+1} · {attempt.answers[question.id]===question.answer?'Đúng':attempt.answers[question.id]===undefined?'Chưa trả lời':'Sai'}</summary>
      <p>{question.prompt}</p><p>Đáp án: {question.options[question.answer]}</p><p>{question.explanation}</p>
    </details>)}
    <a href={href('exams','catalog')}>Về kho đề</a>
  </section>
}
function Attempt({ model, href }) {
  const { attempt,step,remaining } = model
  if (!attempt) return <AsyncState state="empty" title="Chưa có lượt làm" action={<a href={href('exams','catalog')}>Mở kho đề</a>} />
  if (attempt.status==='SUBMITTED') return <Results attempt={attempt} href={href} />
  if (attempt.status==='ABANDONED') return <AsyncState state="empty" title="Đã bỏ lượt làm" action={<a href={href('exams','catalog')}>Mở kho đề</a>} />
  const isMock=attempt.mode==='mock'
  const questions=isMock?attempt.questions.filter((question)=>question.section===step?.id):attempt.questions
  const index=Math.min(model.chapter,questions.length-1)
  const question=questions[index]
  if(!question) return <AsyncState state="empty" title="Phần này không có câu hỏi mẫu" action={<Button onClick={()=>model.finishPart()}>Kết thúc phần</Button>} />
  const selected=attempt.answers[question.id]
  return <section className={styles.panel}>
    <h2>{attempt.title}</h2>
    <div className={styles.row}><Badge>{isMock?'Thi thử · '+step?.name:'Luyện không tính giờ'}</Badge><Badge>Câu {index+1}/{questions.length}</Badge>
      {remaining!==null&&<span className={styles.timer} aria-label="Thời gian còn lại">{Math.floor(remaining/60)}:{String(remaining%60).padStart(2,'0')}</span>}</div>
    <h3>{question.prompt}</h3>
    {question.transcript&&<div><Button variant="secondary" onClick={()=>model.speak(question.transcript)}>Nghe câu mẫu</Button><p role="status">{model.listen}</p></div>}
    <div className={styles.controls} role="group" aria-label="Chọn đáp án">
      {question.options.map((option,idx)=><Button key={option} variant={selected===idx?'primary':'secondary'} aria-pressed={selected===idx} onClick={()=>model.answer(question,idx)}>{option}</Button>)}
    </div>
    {!isMock&&selected!==undefined&&<p role="status">{selected===question.answer?'Đúng.':'Sai.'} {question.explanation}</p>}
    <div className={styles.row}>
      <Button variant="secondary" disabled={index<=0} onClick={model.previous}>Câu trước</Button>
      <Button variant="secondary" disabled={index>=questions.length-1} onClick={model.next}>Câu tiếp</Button>
      <Button onClick={()=>model.finishPart()}>{isMock&&attempt.part<2?'Nộp phần này và sang phần sau':'Nộp bài'}</Button>
      <Button variant="text" onClick={model.openExit}>Bỏ lượt làm</Button>
    </div>
    <p className={styles.detail}>Đáp án đã chọn được lưu trong trình duyệt mẫu.</p>
    <Dialog open={model.confirmExit} onClose={model.closeExit} title="Bỏ lượt đang làm?" description="Lượt đã bỏ sẽ không có điểm hoặc kết quả bài giao.">
      <div className={styles.row}><Button variant="secondary" onClick={model.closeExit}>Tiếp tục làm</Button><Button variant="danger" onClick={model.abandon}>Bỏ lượt</Button></div>
    </Dialog>
  </section>
}
function History({model}) {
  return <section className={styles.panel}>
    {!model.data.attempts.length && <AsyncState state="empty" title="Chưa có lượt thi mẫu" />}
    {model.data.attempts.map((entry)=><article className={styles.entry} key={entry.id}>
      <h2>{entry.title}</h2><p>{entry.mode==='mock'?'Thi thử':'Luyện'} · {entry.status==='RUNNING'?'Đang làm':entry.status==='SUBMITTED'?'Đã nộp':'Đã bỏ'}</p>
      {entry.status==='SUBMITTED'&&<p>Đúng {assess(entry).score}/{assess(entry).total} câu</p>}
      <a className={styles.link} href={model.urlFor(entry.id)}>{entry.status==='RUNNING'?'Tiếp tục':'Xem lượt làm'}</a>
    </article>)}
  </section>
}
const pages = { catalog: Catalog, attempt: Attempt, history: History }
export function ExamsFlowPage(props) {
  if (['grammar-editor', 'question-bank', 'exam-editor'].includes(props.screen))
    return <AuthoringPages screen={props.screen} href={props.href} />
  if ((!props.screen || props.screen === 'catalog') && !props.assignment)
    return <PublishedExamCatalogPage href={props.href} />
  if (props.screen === 'attempt' && !props.assignment) return <LiveExamAttemptPage href={props.href} />
  if (props.screen === 'history' && !props.assignment) return <LiveExamHistoryPage href={props.href} />
  if (props.screen === 'moderation') return <ContentModerationPage href={props.href} />
  return <DemoExamsFlowPage {...props} />
}

function DemoExamsFlowPage(props) {
  const {screen='catalog',href,assignmentReturnHref}=props
  const model=useExams(props)
  const Page=pages[screen]
  return <div className={styles.shell}>
    <header className={styles.heading}><h1>{headings[screen]??'Đề JLPT'}</h1><p>Đề và kết quả luyện tập mẫu trên trình duyệt.</p></header>
    {assignmentReturnHref&&<a className={styles.link} href={assignmentReturnHref}>Về bài được giao</a>}
    {model.message&&<p role="status">{model.message}</p>}
    {Page?<Page {...props} model={model}/>:<AsyncState state="empty" title="Không tìm thấy màn hình" action={<a href={href()}>Về trang chủ</a>}/>}
  </div>
}
