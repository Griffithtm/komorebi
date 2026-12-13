import { useState, useEffect } from 'react'
import { assess, examQuestions, getExamStore, idOf, isQuestionLocked, publishError, publishedQuestions, saveExamStore, sections } from './examStore.js'

export function useExams({ assignment, onStart, onComplete, href, onNotice }) {
  const query = new URLSearchParams(globalThis.location?.search)
  const [data, setData] = useState(getExamStore)
  const [message,setMessage] = useState('')
  const [level,setLevel] = useState(query.get('level') === 'N4' ? 'N4':'N5')
  const [type,setType] = useState('all')
  const [choice,setChoice] = useState(query.get('exam') ?? '')
  const [attemptId,setAttemptId] = useState(query.get('attempt') ?? '')
  const [clock,setClock] = useState(Date.now)
  const [pickedQuestion,setPickedQuestion] = useState('')
  const [pickedGrammar,setPickedGrammar] = useState('')
  const [pickedDraft,setPickedDraft] = useState('')
  const [chapter,setChapter] = useState(0)
  const [confirmExit,setConfirmExit] = useState(false)
  const [listen,setListen] = useState('')
  const attempt = data.attempts.find(({id})=>id===attemptId)
  const activeExam = data.exams.find(({id})=>id===choice)
  const activeQuestion=data.questions.find(({id})=>id===pickedQuestion)
  const activeGrammar=data.grammar.find(({id})=>id===pickedGrammar)
  const activeDraft=data.exams.find(({id})=>id===pickedDraft)
  const editingVersion=activeGrammar?.versions.find(({status})=>status==='DRAFT')
  const step = attempt?.mode === 'mock' ? sections[attempt.part] : null
  const remaining = step && attempt.status === 'RUNNING' ? Math.max(0,Math.ceil((attempt.deadline-clock)/1000)) : null
  function update(change) {
    const next=change(data)
    setData(next)
    saveExamStore(next)
  }
  function patchAttempt(current,next) {
    update((prev)=>({...prev,attempts:prev.attempts.map((item)=>item.id===current.id ? {...item,...next}:item)}))
  }
  function urlFor(id) {
    const params=new URLSearchParams(globalThis.location?.search)
    params.set('attempt',id)
    return href('exams','attempt')+'?'+params
  }
  function start(exam, mode) {
    if (!exam) return setMessage('Chọn đề trong kho để bắt đầu.')
    if (assignment && mode==='mock' && !assignment.id) return setMessage('Bài giao mẫu chưa sẵn sàng.')
    const pending = data.attempts.find((entry)=>entry.status==='RUNNING' && entry.mode===mode)
    if (pending) {
      if (pending.assignmentId !== (assignment?.id ?? '')) return setMessage('Bạn có một lượt đang làm ở chế độ này. Mở lịch sử để tiếp tục hoặc bỏ lượt.')
      window.location.assign(urlFor(pending.id))
      return
    }
    const stamp=Date.now()
    const entry={ id:idOf(),examId:exam.id,title:exam.title,level:exam.level,mode,status:'RUNNING', part:0,
      deadline:stamp+(exam.minutes.vocabulary??8)*60000, minutes:exam.minutes,started:stamp,answers:{},questions:examQuestions(data,exam),
      assignmentId:assignment?.id??'',assignClassId:assignment?.classId??'' }
    update((prev)=>({...prev,attempts:[entry,...prev.attempts]}))
    if (mode === 'mock') onStart?.()
    window.location.assign(urlFor(entry.id))
  }
  function finishPart({ automatic=false }={}) {
    if (!attempt || attempt.status!=='RUNNING') return
    if (attempt.mode==='mock' && attempt.part<sections.length-1) {
      const next=attempt.part+1
      const from=automatic ? attempt.deadline : Date.now()
      patchAttempt(attempt,{part:next,deadline:from+(attempt.minutes[sections[next].id]??8)*60000})
      setMessage('Đã khóa phần trước và chuyển sang phần kế tiếp.')
      setChapter(0)
      return
    }
    patchAttempt(attempt,{status:'SUBMITTED',finished:Date.now()})
    if (attempt.mode==='mock' && attempt.assignmentId && attempt.assignmentId===assignment?.id) onComplete?.(assess(attempt))
    setMessage('Đã nộp lượt làm đề mẫu.')
  }
  useEffect(()=>{
    if (remaining===null) return
    if (remaining===0) { finishPart({automatic:true}); return }
    const timer=setInterval(()=>setClock(Date.now()),500)
    return ()=>clearInterval(timer)
  },[remaining,attempt?.part,attempt?.id])
  function answer(question,index) {
    if (attempt.status!=='RUNNING' || attempt.mode==='mock' && (question.section !== step?.id || Date.now()>=attempt.deadline)) return
    patchAttempt(attempt,{answers:{...attempt.answers,[question.id]:index}})
  }
  function speak(transcript) {
    if (!transcript || !globalThis.speechSynthesis || !globalThis.SpeechSynthesisUtterance) return setListen('Thiết bị không hỗ trợ phát câu nghe mẫu.')
    const voice=speechSynthesis.getVoices().find((item)=>item.lang.startsWith('ja'))
    if (!voice) return setListen('Chưa có giọng tiếng Nhật trên thiết bị.')
    const utterance=new SpeechSynthesisUtterance(transcript)
    utterance.voice=voice; utterance.lang='ja-JP'; speechSynthesis.cancel(); speechSynthesis.speak(utterance)
    setListen('')
  }
  const form=(event)=>{event.preventDefault();return Object.fromEntries(new FormData(event.currentTarget))}
  function addQuestion(event) {
    const input=form(event)
    const options=input.options.split('|').map((value)=>value.trim())
    if (!input.prompt.trim() || options.length!==4 || new Set(options).size!==4 || options.some((value)=>!value)) return setMessage('Nhập nội dung và 4 lựa chọn khác nhau, ngăn cách bằng |.')
    if (input.section==='listening' && !input.transcript.trim()) return setMessage('Cần văn bản phát âm mẫu cho câu nghe.')
    const group=data.groups.find(({id})=>id===input.group)
    if (group && (group.section!==input.section || group.level!==input.level)) return setMessage('Câu và nhóm phải cùng cấp, cùng phần.')
    if (activeQuestion && isQuestionLocked(data,activeQuestion.id)) return setMessage('Câu đã được dùng, hãy nhân bản trước khi sửa.')
    const entry={...input,id:activeQuestion?.id??idOf(),options,answer:Number(input.correct)-1,hidden:activeQuestion?.hidden??false}
    update((prev)=>({...prev,questions:[...prev.questions.filter(({id})=>id!==entry.id),entry]}));setPickedQuestion('');event.currentTarget.reset();setMessage('Đã lưu câu hỏi mẫu.')
  }
  function cloneQuestion(question) {
    const entry={...question,id:idOf(),hidden:false,group:''}
    update((prev)=>({...prev,questions:[...prev.questions,entry]}));setPickedQuestion(entry.id);setMessage('Đã nhân bản câu hỏi.')
  }
  function addGroup(event) {
    const entry={...form(event),id:idOf(),hidden:false}
    update((prev)=>({...prev,groups:[...prev.groups,entry]}));event.currentTarget.reset();setMessage('Đã tạo nhóm câu mẫu.')
  }
  function cloneGroup(group) {
    const entry={...group,id:idOf(),title:group.title+' · Bản sao',hidden:false}
    const copies=data.questions.filter((item)=>item.group===group.id&&!item.hidden).map((item)=>({...item,id:idOf(),group:entry.id}))
    update((prev)=>({...prev,groups:[...prev.groups,entry],questions:[...prev.questions,...copies]}))
    setMessage('Đã nhân bản nhóm và câu hỏi còn dùng được.')
  }
  function saveDraft(event) {
    event.preventDefault()
    const fields=new FormData(event.currentTarget)
    const nextLevel=fields.get('level')
    const ids=fields.getAll('questions')
    const entry={id:activeDraft?.id??idOf(),title:String(fields.get('title')).trim(),level:nextLevel,type:fields.get('type'),
      status:'DRAFT',checked:false,questionIds:ids,minutes:Object.fromEntries(sections.map(({id})=>[id,Number(fields.get(id))]))}
    if (!entry.title || !Object.values(entry.minutes).every((value)=>value>=1&&value<=120)) return setMessage('Nhập tên đề và thời gian hợp lệ.')
    update((prev)=>({...prev,exams:[...prev.exams.filter(({id})=>id!==entry.id),entry]}));setPickedDraft(entry.id);setMessage('Đã lưu đề nháp mẫu.')
  }
  function changeExam(exam,status,reason='') {
    if (status==='PUBLISHED' && exam.status==='DRAFT') {
      const problem=publishError(data,exam)
      if(problem)return setMessage(problem)
    }
    if(status==='HIDDEN' && !reason.trim())return setMessage('Nhập lý do gỡ.')
    update((prev)=>({...prev,exams:prev.exams.map((item)=>item.id===exam.id ? {...item,status,reason,
      snapshot:status==='PUBLISHED' ? examQuestions(data,exam) : item.snapshot }:item)}))
    if(status==='HIDDEN') onNotice?.({audience:['content-manager','teacher'],message:'Đề mẫu đã được gỡ: '+exam.title})
    if(status==='PUBLISHED' && exam.status==='HIDDEN') onNotice?.({audience:'content-manager',message:'Đề mẫu đã được khôi phục: '+exam.title})
    setMessage('Đã cập nhật trạng thái đề.')
  }
  function cloneExam(exam) {
    const ids=new Set(publishedQuestions(data,exam.level).map(({id})=>id))
    const entry={...exam,id:idOf(),title:exam.title+' · Bản sao',status:'DRAFT',checked:false,snapshot:undefined,questionIds:exam.questionIds.filter((id)=>ids.has(id))}
    update((prev)=>({...prev,exams:[...prev.exams,entry]}));setPickedDraft(entry.id);setMessage('Đã nhân bản đề.')
  }
  function saveGrammar(event) {
    const fields=form(event)
    const version={...fields, id:editingVersion?.id??idOf(),status:'DRAFT',checked:false}
    const existing=activeGrammar
    if (!existing && data.grammar.some(({code})=>code===fields.code.trim())) return setMessage('Mã điểm ngữ pháp đã có.')
    const entry={id:existing?.id??idOf(),code:existing?.code??fields.code.trim(),title:fields.title,level:fields.level,versions:[...(existing?.versions??[]).filter(({id})=>id!==version.id),version]}
    update((prev)=>({...prev,grammar:[...prev.grammar.filter(({id})=>id!==entry.id),entry]}));setPickedGrammar(entry.id);setMessage('Đã lưu phiên bản nháp.')
  }
  function grammarState(entry,version,status,reason='') {
    if (status==='HIDDEN' && !reason.trim()) return setMessage('Nhập lý do gỡ.')
    if (version.status==='HIDDEN' && status==='PUBLISHED' && entry.versions.some((item)=>item.status==='PUBLISHED'&&item.id!==version.id)) return setMessage('Đã có phiên bản mới được đăng.')
    if (status==='PUBLISHED' && (!version.choice || !version.ordering || !version.source)) return setMessage('Điền đủ nguồn và hai dạng bài tập.')
    update((prev)=>({...prev,grammar:prev.grammar.map((item)=>item.id!==entry.id?item:{...item,versions:item.versions
      .filter((part)=>part.id!==version.id||status!=='DELETE')
      .map((part)=>part.id===version.id ? {...part,status,reason}:status==='PUBLISHED'&&part.status==='PUBLISHED'?{...part,status:'ARCHIVED'}:part)})}))
    if (status==='HIDDEN') onNotice?.({audience:'content-manager',message:'Phiên bản ngữ pháp mẫu bị gỡ: '+entry.title})
    setMessage('Đã cập nhật phiên bản ngữ pháp.')
  }
  function moderate(event,kind,entry) {
    const {reason}=form(event)
    if (!entry.hidden && !reason.trim()) return setMessage('Nhập lý do gỡ.')
    update((prev)=>({...prev,[kind]:prev[kind].map((item)=>item.id===entry.id?{...item,hidden:!item.hidden,reason}:item)}))
    setMessage('Đã cập nhật trạng thái hậu kiểm.')
  }
  function markChecked(kind,id) {
    update((prev)=>({...prev,[kind]:prev[kind].map((item)=>item.id===id ? {...item,checked:true}:item)}))
    setMessage('Đã đánh dấu hậu kiểm.')
  }
  return {data,message,level,type,activeExam,attempt,remaining,step,chapter,confirmExit,listen,activeQuestion,activeGrammar,editingVersion,activeDraft,
    selectLevel:(event)=>{setLevel(event.target.value);setChoice('')}, selectType:(event)=>setType(event.target.value),selectExam:setChoice,
    start,finishPart,answer,speak, urlFor, next:()=>setChapter(chapter+1),previous:()=>setChapter(Math.max(0,chapter-1)),
    openExit:()=>setConfirmExit(true),closeExit:()=>setConfirmExit(false),abandon:()=>{patchAttempt(attempt,{status:'ABANDONED'});setConfirmExit(false)},
    setPickedQuestion,setPickedGrammar,setPickedDraft,addQuestion,cloneQuestion,addGroup,cloneGroup,saveDraft,changeExam,cloneExam,
    removeDraft:(id)=>{update((prev)=>({...prev,exams:prev.exams.filter((item)=>item.id!==id||item.status!=='DRAFT')}));setPickedDraft('')},
    saveGrammar,grammarState,moderate,markChecked, changeExamFromForm:(event,entry)=>changeExam(entry,entry.status==='HIDDEN'?'PUBLISHED':'HIDDEN',form(event).reason),
  }
}
