import assert from 'node:assert/strict'
import test from 'node:test'
import { portalHref, parsePortalRoute, portalNavigation, isPortalItemCurrent } from '../src/app/portalRoutes.js'
import { getExamStore, assess, examQuestions, publishError } from '../src/features/exams/model/examStore.js'
import { csvFields, readClassPreview, findPreviewAssignment, recordAssignmentCompletion, validFutureDate } from '../src/features/classes/model/classStore.js'
import { kana, kanaRows } from '../src/features/practice/model/library.js'
import { localDay, updateProgress, seedProgress } from '../src/features/practice/model/progress.js'

test('mỗi liên kết trong menu trỏ đúng màn và đúng vai trò', () => {
  for (const [role, groups] of Object.entries(portalNavigation)) {
    for (const {items} of groups) {
      for (const {flow,screen} of items) {
        const route = parsePortalRoute(portalHref(role,flow,screen))
        assert.deepEqual([route.role.theme,route.flow,route.screen,route.permitted],[role,flow,screen,true])
      }
    }
  }
  assert.equal(parsePortalRoute('/guest/practice/quiz').permitted,false)
  assert.equal(parsePortalRoute('/learner/exams/attempt').permitted,true)
  assert.equal(parsePortalRoute('/guest/classes/gradebook').permitted,false)
})

test('BF02: one Quiz sidebar entry stays active for every quiz type; game is a separate screen', () => {
  const links = portalNavigation.learner.flatMap((group) => group.items).filter((item) => item.screen === 'quiz')
  assert.equal(links.length, 1)
  for (const search of ['', '?type=vocabulary', '?type=vocabulary&mode=WORD_MEANING']) {
    const url = new URL('/learner/practice/quiz' + search, 'http://localhost')
    const route = parsePortalRoute(url.pathname)
    assert.deepEqual(links.filter((item) => isPortalItemCurrent(item, route.flow, route.screen)).map((item) => item.name), ['Quiz'])
  }
  assert.equal(isPortalItemCurrent(links[0], 'practice', 'game'), false)
})

test('đề rút gọn có đủ ba phần, kết quả Thi thử xét cả điểm sàn', () => {
  const store=getExamStore()
  const exam=store.exams[0]
  const questions=examQuestions(store,exam)
  assert.equal(questions.length,15)
  assert.equal(publishError(store,exam),'')
  assert.match(publishError(store,{...exam,type:'full'}),/Phụ lục A/)
  const answers=Object.fromEntries(questions.filter(({section})=>section!=='listening').map(({id,answer})=>[id,answer]))
  assert.equal(assess({questions,answers,level:exam.level}).passed,false)
})

test('bài giao chỉ nhận kết quả mẫu một lần và bảo vệ công thức CSV', () => {
  const item=readClassPreview().classes[0]
  const open=findPreviewAssignment(item.id,item.assignments[0].id)
  assert.equal(recordAssignmentCompletion(open,{score:2,total:3}),true)
  assert.equal(recordAssignmentCompletion(open,{score:3,total:3}),false)
  assert.equal(findPreviewAssignment(item.id,'missing'),null)
  assert.equal(validFutureDate('2026-12-12T00:00:00Z',Date.parse('2026-12-11T00:00:00Z')),true)
  assert.equal(csvFields(['=1+1','câu "mẫu"']),'"\'=1+1","câu ""mẫu"""')
})

test('tô kana không thay mức thuộc, còn bảng có đủ 208 kana', () => {
  assert.equal(kana.length,208)
  const data=seedProgress()
  const item=kanaRows('basic','hiragana')[0].items[0]
  const next=updateProgress(data,{item,kind:'trace',passed:true},localDay())
  assert.deepEqual(next.records,data.records)
  assert.equal(next.xp,2)
})
