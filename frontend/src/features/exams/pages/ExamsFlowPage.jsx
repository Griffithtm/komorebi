import { AsyncState, Badge, Button, Dialog, Select, TextField } from '../../../shared/ui/index.js'
import { assess, examQuestions, isQuestionLocked, publishedQuestions, sections, statuses } from '../model/examStore.js'
import { useExams } from '../model/useExams.js'
import { PublishedExamCatalogPage } from './PublishedExamCatalogPage.jsx'
import { LiveExamAttemptPage } from './LiveExamAttemptPage.jsx'
import { LiveExamHistoryPage } from './LiveExamHistoryPage.jsx'
import { ContentModerationPage } from './ContentModerationPage.jsx'
import styles from './ExamsFlowPage.module.css'

const headings = { catalog:'Kho đề JLPT',attempt:'Làm đề',history:'Lịch sử làm đề','grammar-editor':'Soạn ngữ pháp','question-bank':'Ngân hàng câu hỏi','exam-editor':'Soạn đề JLPT',moderation:'Hậu kiểm nội dung' }
const sectionLabel = (id) => sections.find((item) => item.id === id)?.name
function Levels({ preferred = 'N5', ...props }) {
  return <Select label="Cấp JLPT" defaultValue={props.value ? undefined : preferred} {...props}><option>N5</option><option>N4</option></Select>
}
function SectionChoices(props) {
  return <Select label="Phần thi" {...props}>{sections.map(({id,name})=><option value={id} key={id}>{name}</option>)}</Select>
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
function QuestionBank({model}) {
  const item=model.activeQuestion
  return <>
    <section className={styles.panel}>
      <h2>{item?'Sửa câu hỏi nháp':'Thêm câu hỏi'}</h2>
      <Select label="Chọn câu để sửa" value={item?.id ?? ''} onChange={(event)=>model.setPickedQuestion(event.target.value)}>
        <option value="">Tạo câu mới</option>{model.data.questions.map((question)=><option key={question.id} value={question.id}>{question.level} · {question.prompt}</option>)}
      </Select>
      {item&&isQuestionLocked(model.data,item.id)?<div className={styles.row}>
        <p>Câu hỏi đã được dùng trong đề công bố.</p><Button onClick={()=>model.cloneQuestion(item)}>Nhân bản để sửa</Button>
      </div>:
      <form key={item?.id??'new'} className={styles.form} onSubmit={model.addQuestion}>
        <div className={styles.grid}><Levels name="level" preferred={item?.level}/><SectionChoices name="section" defaultValue={item?.section}/></div>
        <Select label="Nhóm câu" name="group" defaultValue={item?.group??''}><option value="">Câu riêng</option>{model.data.groups.filter((group)=>!group.hidden).map((group)=><option key={group.id} value={group.id}>{group.title}</option>)}</Select>
        <TextField name="prompt" label="Nội dung" defaultValue={item?.prompt} required maxLength={250}/>
        <TextField name="options" label="Bốn lựa chọn cách nhau bằng |" defaultValue={item?.options.join(' | ')} required maxLength={300}/>
        <TextField name="correct" type="number" min="1" max="4" label="Vị trí đáp án đúng" defaultValue={item?item.answer+1:1} required/>
        <TextField name="explanation" label="Giải thích" defaultValue={item?.explanation} required maxLength={300}/>
        <TextField name="transcript" label="Văn bản tiếng Nhật cho câu nghe mẫu" defaultValue={item?.transcript} maxLength={400}/>
        <TextField name="source" label="Nguồn" defaultValue={item?.source} required maxLength={120}/>
        <div><Button type="submit">Lưu câu hỏi</Button></div>
      </form>}
    </section>
    <section className={styles.panel}><h2>Nhóm câu hỏi và tư liệu dùng chung</h2>
      <form className={styles.form} onSubmit={model.addGroup}>
        <TextField name="title" label="Tên nhóm" required maxLength={120}/>
        <div className={styles.grid}><Levels name="level"/><SectionChoices name="section"/></div>
        <TextField name="material" label="Đoạn đọc hoặc nội dung nghe dùng chung" required maxLength={600}/>
        <div><Button type="submit">Tạo nhóm câu</Button></div>
      </form>
      {model.data.groups.map((group)=><div className={styles.entry} key={group.id}><p>{group.title} · {group.level} · {sectionLabel(group.section)}</p><Button variant="secondary" onClick={()=>model.cloneGroup(group)}>Nhân bản nhóm</Button></div>)}
    </section>
  </>
}
function ExamEditor({model}) {
  const draft=model.activeDraft
  return <>
    <section className={styles.panel}><h2>Danh sách đề</h2>
      {model.data.exams.map((entry)=><article className={styles.entry} key={entry.id}>
        <h3>{entry.title}</h3><Badge>{statuses[entry.status]}</Badge>
        <div className={styles.row}>
          {entry.status==='DRAFT'&&<><Button variant="secondary" onClick={()=>model.setPickedDraft(entry.id)}>Sửa đề nháp</Button><Button onClick={()=>model.changeExam(entry,'PUBLISHED')}>Đăng đề</Button><Button variant="text" onClick={()=>model.removeDraft(entry.id)}>Xóa nháp</Button></>}
          {entry.status==='PUBLISHED'&&<Button variant="secondary" onClick={()=>model.changeExam(entry,'ARCHIVED')}>Lưu trữ đề</Button>}
          <Button variant="secondary" onClick={()=>model.cloneExam(entry)}>Nhân bản đề</Button>
        </div>
      </article>)}
    </section>
    <section className={styles.panel}><h2>{draft?'Sửa đề nháp':'Tạo đề nháp'}</h2>
      {draft&&<div><Button variant="text" onClick={()=>model.setPickedDraft('')}>Tạo đề khác</Button></div>}
      <form className={styles.form} key={draft?.id??'new'} onSubmit={model.saveDraft}>
        <TextField name="title" label="Tên đề" defaultValue={draft?.title} required maxLength={120}/>
        <div className={styles.grid}><Levels name="level" preferred={draft?.level}/>
          <Select label="Loại đề" name="type" defaultValue={draft?.type??'short'}><option value="short">Rút gọn</option><option value="full">Đầy đủ</option></Select></div>
        {sections.map(({id,name,minutes})=><fieldset key={id} className={styles.choices}>
          <legend>{name}</legend>
          <TextField name={id} type="number" label="Số phút" defaultValue={draft?.minutes[id]??minutes} min="1" max="120" required/>
          <details><summary>Chọn câu hỏi</summary>{['N5','N4'].flatMap((level)=>publishedQuestions(model.data,level).filter((item)=>item.section===id)).map((question)=><label key={question.id}>
            <input type="checkbox" name="questions" value={question.id} defaultChecked={draft?.questionIds.includes(question.id)}/>{question.level} · {question.prompt}
          </label>)}</details>
        </fieldset>)}
        <div><Button type="submit">Lưu đề nháp</Button></div>
      </form>
    </section>
  </>
}
function GrammarEditor({model}) {
  const {activeGrammar:entry,editingVersion:version}=model
  return <>
    <section className={styles.panel}><h2>Điểm ngữ pháp và phiên bản</h2>
      <Select label="Điểm ngữ pháp" value={entry?.id??''} onChange={(event)=>model.setPickedGrammar(event.target.value)}>
        <option value="">Soạn điểm mới</option>{model.data.grammar.map((item)=><option key={item.id} value={item.id}>{item.title}</option>)}
      </Select>
      {entry?.versions.map((item)=><article className={styles.entry} key={item.id}><p>{item.structure} · {statuses[item.status]}</p>
        <div className={styles.row}>{item.status==='DRAFT'&&<><Button onClick={()=>model.grammarState(entry,item,'PUBLISHED')}>Đăng phiên bản</Button><Button variant="text" onClick={()=>model.grammarState(entry,item,'DELETE')}>Xóa nháp</Button></>}
          {item.status==='PUBLISHED'&&<Button variant="secondary" onClick={()=>model.grammarState(entry,item,'ARCHIVED')}>Lưu trữ điểm ngữ pháp</Button>}</div>
      </article>)}
    </section>
    <section className={styles.panel}><h2>{entry?'Soạn phiên bản':'Soạn điểm ngữ pháp'}</h2>
      <form className={styles.form} onSubmit={model.saveGrammar} key={(entry?.id??'new')+'-'+(version?.id??'draft')}>
        <div className={styles.grid}><TextField name="code" label="Mã điểm" defaultValue={entry?.code} readOnly={Boolean(entry)} required maxLength={30}/><Levels name="level" preferred={entry?.level}/></div>
        <TextField name="title" label="Tên bài" defaultValue={entry?.title} required maxLength={120}/>
        <TextField name="order" type="number" min="1" label="Thứ tự trong cấp" defaultValue={version?.order??1} required/>
        <TextField name="structure" label="Cấu trúc" defaultValue={version?.structure} required/>
        <TextField name="explanation" label="Giải thích" defaultValue={version?.explanation} required/>
        <TextField name="example" label="Ví dụ và cách đọc furigana" defaultValue={version?.example} required/>
        <TextField name="source" label="Nguồn" defaultValue={version?.source} required/>
        <TextField name="choice" label="Bài chọn đáp án và các phương án" defaultValue={version?.choice} required/>
        <TextField name="ordering" label="Thành phần sắp xếp cách nhau bằng |" defaultValue={version?.ordering} required/>
        <div><Button type="submit">Lưu phiên bản nháp</Button></div>
      </form>
    </section>
  </>
}
function Moderation({model}) {
  return <>
    <section className={styles.panel}><h2>Đề đã công bố</h2>
      {model.data.exams.filter(({status})=>['PUBLISHED','HIDDEN'].includes(status)).map((item)=><article className={styles.entry} key={item.id}>
        <h3>{item.title}</h3><Badge>{statuses[item.status]}</Badge><p>{item.checked?'Đã hậu kiểm':'Chờ hậu kiểm'}</p>
        <form className={styles.form} onSubmit={(event)=>model.changeExamFromForm(event,item)}>
          {item.status==='PUBLISHED'&&<TextField name="reason" label="Lý do gỡ đề" required maxLength={200}/>}
          <div className={styles.row}><Button variant="secondary" onClick={()=>model.markChecked('exams',item.id)}>Đánh dấu đã kiểm</Button>
            <Button type="submit" variant={item.status==='PUBLISHED'?'danger':'secondary'}>{item.status==='PUBLISHED'?'Gỡ đề':'Khôi phục đề'}</Button></div>
        </form>
      </article>)}
    </section>
    <section className={styles.panel}><h2>Phiên bản ngữ pháp</h2>
      {model.data.grammar.flatMap((entry)=>entry.versions.filter(({status})=>['PUBLISHED','HIDDEN'].includes(status)).map((version)=><article className={styles.entry} key={version.id}><h3>{entry.title}</h3><p>{statuses[version.status]}</p>
        <form className={styles.form} onSubmit={(event)=>{event.preventDefault();model.grammarState(entry,version,version.status==='HIDDEN'?'PUBLISHED':'HIDDEN',String(new FormData(event.currentTarget).get('reason')??''))}}>
          {version.status==='PUBLISHED'&&<TextField name="reason" label="Lý do gỡ phiên bản" required maxLength={200}/>}
          <div><Button type="submit" variant="secondary">{version.status==='HIDDEN'?'Khôi phục phiên bản':'Gỡ phiên bản'}</Button></div>
        </form></article>))}
    </section>
    <section className={styles.panel}><h2>Gỡ câu hoặc nhóm riêng lẻ</h2>
      {['questions','groups'].map((kind)=><details key={kind}><summary>{kind==='questions'?'Câu hỏi':'Nhóm câu hỏi'}</summary>
        {model.data[kind].map((item)=><article className={styles.entry} key={item.id}><h3>{item.prompt??item.title}</h3>
          <p>{item.hidden?'Đã gỡ':'Có thể sử dụng'} · Đề liên quan: {model.data.exams.filter(({questionIds})=>questionIds.includes(item.id)||kind==='groups'&&model.data.questions.some((q)=>q.group===item.id&&questionIds.includes(q.id))).map(({title})=>title).join(', ')||'—'}</p>
          <form className={styles.form} onSubmit={(event)=>model.moderate(event,kind,item)}>
            {!item.hidden&&<TextField name="reason" label="Lý do gỡ" required maxLength={200}/>}
            <div><Button variant="secondary" type="submit">{item.hidden?'Khôi phục':'Gỡ nội dung'}</Button></div>
          </form></article>)}
      </details>)}
    </section>
  </>
}

const pages={catalog:Catalog,attempt:Attempt,history:History,'question-bank':QuestionBank,'exam-editor':ExamEditor,'grammar-editor':GrammarEditor,moderation:Moderation}
export function ExamsFlowPage(props) {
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
