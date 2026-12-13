const KEY = 'komorebi-preview-exams-v1'
const rows = [
  ['vocabulary','「学校」の読み方は？',['がっこう','こうこう','せんせい','がくせい'],0,'学校 đọc là がっこう。'],
  ['vocabulary','「毎日」の意味は？',['hằng năm','mỗi ngày','hôm nay','ngày mai'],1,'毎 ngày nào cũng; 毎日 nghĩa là mỗi ngày.'],
  ['vocabulary','「本」の読み方は？',['ほん','ぼん','はん','もと'],0,'本 đọc là ほん khi nghĩa là sách.'],
  ['vocabulary','「電車」の意味は？',['xe buýt','ga','tàu điện','máy bay'],2,'電車 là tàu điện.'],
  ['vocabulary','「今日」の読み方は？',['あした','きのう','きょう','こんげつ'],2,'今日 là hôm nay, đọc là きょう.'],
  ['grammar','わたし（　）学生です。',['に','の','は','を'],2,'は nêu chủ đề.'],
  ['grammar','水（　）飲みます。',['を','に','が','で'],0,'を đánh dấu tân ngữ.'],
  ['grammar','七時（　）起きます。',['を','に','の','は'],1,'に đi với một mốc thời gian.'],
  ['grammar','学校（　）勉強します。',['へ','を','の','で'],3,'で chỉ nơi diễn ra hành động.'],
  ['grammar','田中さん（　）本です。',['が','の','で','に'],1,'の thể hiện sở hữu.'],
  ['listening','Đi học bằng gì?',['đi bộ','tàu điện','xe buýt','xe đạp'],1,'Người nói sử dụng 電車.', '電車で学校へ行きます。'],
  ['listening','Người nói thức dậy lúc mấy giờ?',['5 giờ','6 giờ','7 giờ','8 giờ'],2,'七時 là 7 giờ.', '七時に起きます。'],
  ['listening','Người nói mua gì?',['sách','nước','vé','bút'],0,'本 là sách.', '本を買いました。'],
  ['listening','Người nói làm gì vào Chủ nhật?',['đi học','mua sắm','đi bộ','xem phim'],3,'映画を見ます là xem phim.', '日曜日に映画を見ます。'],
  ['listening','Đang nói về ngày nào?',['thứ Hai','thứ Tư','thứ Sáu','Chủ nhật'],1,'水曜日 là thứ Tư.', '今日は水曜日です。'],
]
const n4 = [
  ['vocabulary','「図書館」の読み方は？',['としょかん','としょうかん','びょういん','きょうしつ'],0,'図書館 đọc là としょかん.'],
  ['vocabulary','「海岸」の意味は？',['bờ biển','nhà ga','đường núi','nước ngoài'],0,'海岸 nghĩa là bờ biển.'],
  ['vocabulary','「切符」の読み方は？',['きっぷ','きふ','せつふ','きぷ'],0,'切符 đọc là きっぷ.'],
  ['vocabulary','「会議」の意味は？',['nhạc','họp','ảnh','giấy'],1,'会議 là cuộc họp.'],
  ['vocabulary','「運転」の読み方は？',['うんでん','うんてん','うんどう','うてん'],1,'運転 đọc là うんてん.'],
  ['grammar','日本語で話す（　）ができます。',['ため','とき','こと','ところ'],2,'ことができます nói về khả năng.'],
  ['grammar','休みの日は本を読んだり、映画を見たり（　）。',['います','です','します','あります'],2,'Mẫu ～たり～たりします.'],
  ['grammar','急いだ（　）がいいです。',['もの','ほう','こと','とき'],1,'～たほうがいい là lời khuyên.'],
  ['grammar','宿題をして（　）、遊びます。',['から','のに','だけ','まで'],0,'～てから nghĩa là sau khi.'],
  ['grammar','雨が降って（　）、出かけます。',['まで','でも','も','から'],2,'～ても diễn tả dù có.'],
  ...rows.slice(10),
]
export const sections = [
  {id:'vocabulary', name:'Từ vựng', minutes:8}, {id:'grammar',name:'Ngữ pháp và đọc hiểu', minutes:12},
  {id:'listening',name:'Nghe',minutes:10},
]
export const statuses = {DRAFT:'Nháp', PUBLISHED:'Đã đăng', HIDDEN:'Đã gỡ', ARCHIVED:'Đã lưu trữ'}
export const idOf = () => crypto.randomUUID()
const questionRows = (data, level) => data.map(([section,prompt,options,answer,explanation,transcript],idx) => ({
  id: level + '-' + (idx+1), section, level, prompt, options, answer, explanation, transcript:transcript ?? '', group:'', source:'Câu mẫu tự biên soạn', hidden:false,
}))
function seed() {
  const questions = [...questionRows(rows,'N5'),...questionRows(n4,'N4')]
  return {
    questions, groups:[],
    exams:['N5','N4'].map((level) => ({id:'demo-'+level, title:'JLPT '+level+' · Đề rút gọn mẫu', level, type:'short', status:'PUBLISHED',
      questionIds:questions.filter((question) => question.level === level).map(({id})=>id), minutes:Object.fromEntries(sections.map(({id,minutes})=>[id,minutes])), checked:false})),
    grammar:[{id:'g-n5',code:'N5-WA',title:'Trợ từ chủ đề は',level:'N5',versions:[{id:'g-v1',status:'PUBLISHED',order:1,structure:'N は N です',explanation:'は nêu chủ đề.',example:'私は学生です。',source:'Ví dụ tự soạn',choice:'わたし（　）学生です。|は|を',ordering:'わたし|は|学生|です',checked:false}]}],
    attempts:[],
  }
}
export function getExamStore() {
  try { const value=JSON.parse(localStorage.getItem(KEY)); if (value?.exams && value?.attempts && value?.grammar && value?.questions) return value }
  catch { /* Keep the sample usable without storage. */ }
  return seed()
}
export function saveExamStore(next) {
  try { localStorage.setItem(KEY,JSON.stringify(next)) } catch { /* In-memory state remains usable. */ }
}
export function examQuestions(store, exam) {
  return exam.snapshot ?? exam.questionIds.map((id) => store.questions.find((question) => question.id === id)).filter(Boolean)
}
export function publishedQuestions(store, level) {
  return store.questions.filter((question) => question.level === level && !question.hidden && !store.groups.find((group) => group.id === question.group)?.hidden)
}
export function isQuestionLocked(store, id) {
  return store.exams.some(({status,questionIds}) => status !== 'DRAFT' && questionIds.includes(id))
}
export function publishError(store, exam) {
  if (exam.type === 'full') return 'Chưa thể đăng đề đầy đủ cho đến khi nhóm chốt Phụ lục A.'
  const selected = examQuestions(store,exam)
  const permitted = publishedQuestions(store,exam.level)
  if (selected.some(({id}) => !permitted.some((item) => item.id === id))) return 'Bỏ câu hoặc nhóm đã bị gỡ khỏi đề.'
  if (selected.some((question) => question.group && permitted.some((item) => item.group === question.group && !exam.questionIds.includes(item.id)))) return 'Đưa đầy đủ câu của nhóm dùng chung vào cùng đề.'
  if (sections.some(({id}) => selected.filter((item) => item.section === id).length < 5)) return 'Đề rút gọn cần ít nhất 5 câu cho mỗi phần.'
  return ''
}
export function assess(attempt) {
  const correct = (question) => attempt.answers[question.id] === question.answer
  const score = attempt.questions.filter(correct).length
  const listening = attempt.questions.filter(({section})=>section==='listening')
  const other = attempt.questions.filter(({section})=>section!=='listening')
  const language = other.length ? Math.round(120 * other.filter(correct).length / other.length) : 0
  const heard = listening.length ? Math.round(60 * listening.filter(correct).length / listening.length) : 0
  return { score,total:attempt.questions.length,language,heard,passed:language>=38 && heard>=19 && language+heard>=(attempt.level==='N5'?80:90) }
}
