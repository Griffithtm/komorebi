import { useRef, useState } from 'react'
import { grammar, kana, kanji, words, itemKey } from './library.js'
import { makeQuiz } from './quiz.js'
import { localDay, usePracticeProgress } from './progress.js'

const media = import.meta.glob('../assets/strokes/*.svg', { eager: true, import: 'default', query: '?url&no-inline' })
export function strokeReference(glyph, key) {
  if (key) {
    const file = /^kanjivg\/([0-9a-f]{5}\.svg)$/.exec(key)?.[1]
    return file ? media['../assets/strokes/' + file] : undefined
  }
  if (!glyph || Array.from(glyph).length !== 1) return undefined
  return media['../assets/strokes/' + glyph.codePointAt(0).toString(16).padStart(5, '0') + '.svg']
}
export const writingTargets = { kana:['あ','い','う'], kanji:['学','校','本'], grammar:grammar.slice(0,2).map(({id}) => id) }

export function usePracticePage({ role, assignment, onComplete, onStart }) {
  const query = new URLSearchParams(globalThis.location?.search)
  const guest = role === 'guest'
  const stored = usePracticeProgress(guest)
  const [script, setScript] = useState(query.get('script') === 'katakana' ? 'katakana' : 'hiragana')
  const [selected, setSelected] = useState(query.get('item') || '')
  const [level, setLevel] = useState(query.get('level') === 'N4' ? 'N4' : 'N5')
  const [writingKind, setWritingKind] = useState(assignment?.kind === 'kanji' ? 'kanji' : ['kanji','word'].includes(query.get('kind')) ? query.get('kind') : 'kana')
  const [wordIndex, setWordIndex] = useState(0)
  const [writingMode, setWritingMode] = useState(assignment ? 'recall' : 'trace')
  const [startedAt, setStartedAt] = useState(0)
  const [paths, setPaths] = useState([])
  const [rejected, setRejected] = useState(0)
  const [message, setMessage] = useState('')
  const [doneItems, setDoneItems] = useState([])
  const [mode, setMode] = useState(query.get('mode') || 'kana-romaji')
  const [count, setCount] = useState(5)
  const [quiz, setQuiz] = useState(null)
  const [choice, setChoice] = useState('')
  const [order, setOrder] = useState([])
  const [grammarFilter, setGrammarFilter] = useState('all')
  const drag = useRef(null)
  const finished = useRef(false)
  const assignedTargets = writingTargets[assignment?.kind] ?? []
  const isWritingAssignment = assignment && ['kana','kanji'].includes(assignment.kind)
  const writingPool = writingKind === 'kanji' ? kanji.filter((item) => item.level === level || assignment)
    : writingKind === 'word' ? words.filter((item) => item.level === level)
    : kana.filter((item) => item.script === script && item.countsForMastery)
  const supported = writingKind === 'kanji' ? [...writingPool, ...['学','校'].map((glyph) => ({id:glyph,glyph,kind:'kanji',level:'N5'}))] : writingPool
  const writingChoices = isWritingAssignment ? assignedTargets.map((glyph) => supported.find((item) => item.glyph === glyph)).filter(Boolean) : supported
  const selectedWriting = writingChoices.find((item) => item.id === selected) ?? writingChoices.find((item) => !doneItems.includes(item.id)) ?? writingChoices[0]
  const glyph = writingKind === 'word' ? Array.from(selectedWriting?.glyph ?? '')[wordIndex] : selectedWriting?.glyph
  const grammarPool = assignment ? grammar.filter((item) => assignedTargets.includes(item.id))
    : grammar.filter((item) => item.level === level && (grammarFilter === 'all' || grammarFilter === 'mastered' && (stored.data.records[itemKey(item)]?.level ?? 0) >= 4 ||
    grammarFilter === 'due' && (stored.data.records[itemKey(item)]?.level ?? 0) > 0 && stored.data.records[itemKey(item)]?.due <= localDay()))
  const selectedGrammar = grammarPool.find((item) => item.id === selected) ?? grammarPool.find(({ id }) => !doneItems.includes(id)) ?? grammarPool[0]

  function clearWriting() {
    setPaths([])
    drag.current = null
    setRejected(0)
    setMessage('')
    setStartedAt(Date.now())
  }
  function completeItem(id) {
    const next = [...new Set([...doneItems,id])]
    setDoneItems(next)
    if (assignment && assignedTargets.length && assignedTargets.every((target) => next.includes(target)) && !finished.current) {
      finished.current = true
      onComplete?.({ score: assignedTargets.length, total: assignedTargets.length })
    }
  }
  function point(event) {
    const box = event.currentTarget.getBoundingClientRect()
    return [100 * (event.clientX - box.left) / box.width, 100 * (event.clientY - box.top) / box.height]
  }
  function pointerStart(event) {
    if (event.pointerType !== 'mouse' || !event.isPrimary || event.button !== 0 || drag.current) return
    event.currentTarget.setPointerCapture(event.pointerId)
    setStartedAt((previous) => previous || Date.now())
    onStart?.()
    const line = [point(event)]
    drag.current = line
    setPaths((last) => [...last, line])
  }
  function pointerMove(event) {
    if (!drag.current || !event.currentTarget.hasPointerCapture(event.pointerId)) return
    const line = [...drag.current, point(event)]
    drag.current = line
    setPaths((last) => [...last.slice(0,-1),line])
  }
  function pointerEnd(event) {
    if (!drag.current || !event.currentTarget.hasPointerCapture(event.pointerId)) return
    const first = drag.current[0]
    const traveled = drag.current.some((entry) => Math.hypot(entry[0] - first[0], entry[1] - first[1]) >= 3)
    if (!traveled) {
      setRejected((value) => value + 1)
      setPaths((last) => last.slice(0,-1))
      setMessage('Nét quá ngắn. Thử lại.')
    } else setMessage('Đã ghi nét mẫu.')
    drag.current = null
  }
  function finishWriting() {
    if (!selectedWriting || !paths.length || paths.every((path) => path.length < 2)) return setMessage('Hãy vẽ ít nhất một nét.')
    const passed = rejected <= 2 && (writingMode !== 'challenge' || Date.now() - startedAt <= 30000)
    if (writingKind === 'word' && passed && wordIndex + 1 < Array.from(selectedWriting.glyph).length) {
      setWordIndex((index) => index + 1)
      clearWriting()
      return
    }
    stored.record({ item:selectedWriting, kind:writingMode === 'trace' ? 'trace' : 'writing', passed })
    if (passed && writingMode !== 'trace') completeItem(selectedWriting.id)
    setMessage(passed ? 'Đã hoàn thành lượt viết mẫu.' : 'Lượt mẫu chưa đạt. Thử lại.')
    setPaths([])
    setStartedAt(0)
  }
  function beginQuiz(game = false) {
    const questions = makeQuiz({ mode:game ? 'kana-romaji' : mode, level, script, count:game ? 5 : count, records:stored.data.records, itemId:query.get('item') })
    setQuiz({ questions, index:0, picked:null, correct:0 })
  }
  function answerQuiz(value) {
    if (!quiz || quiz.picked != null || !quiz.questions[quiz.index]) return
    const question = quiz.questions[quiz.index]
    const passed = value === question.answer
    stored.record({item:question.item,kind:'quiz',passed})
    setQuiz({ ...quiz, picked:value, correct:quiz.correct + Number(passed) })
  }
  function submitGrammar(event) {
    event.preventDefault()
    onStart?.()
    const item = selectedGrammar
    const passed = choice === item.choice.answer && order.join('|') === item.order.join('|')
    stored.record({ item, kind:'grammar', passed })
    setMessage(passed ? 'Đúng cả hai dạng bài.' : 'Chưa đúng cả hai dạng. Kiểm tra trợ từ và thứ tự câu.')
    if (passed) completeItem(item.id)
  }
  return {
    guest, ...stored, script, level, selected, writingMode, writingKind, writingChoices, selectedWriting,
    glyph, paths, rejected, message, doneItems, assignedTargets, mode, count, quiz, choice, order, grammarPool, selectedGrammar, grammarFilter,
    changeScript:(e) => { setScript(e.target.value); setSelected(''); setWordIndex(0); clearWriting() },
    changeLevel:(e) => { setLevel(e.target.value);setSelected('');setWordIndex(0);clearWriting() },
    chooseItem:(id) => { setSelected(id);setWordIndex(0);clearWriting();setChoice('');setOrder([]) },
    changeWritingKind:(e) => { setWritingKind(e.target.value);setSelected('');setWordIndex(0);clearWriting() },
    changeWritingMode:(e) => { setWritingMode(e.target.value);clearWriting() },
    clearWriting, pointerStart,pointerMove,pointerEnd,finishWriting,
    changeMode:(e) => setMode(e.target.value), changeCount:(e) => setCount(Number(e.target.value)),
    beginQuiz, answerQuiz, nextQuiz:() => setQuiz({ ...quiz,index:quiz.index + 1,picked:null }), exitQuiz:() => setQuiz(null),
    changeGrammarFilter:(e) => { setGrammarFilter(e.target.value);setChoice('');setOrder([]);setMessage('') }, chooseAnswer:setChoice,
    addWord:(part) => setOrder([...order,part]), clearOrder:() => setOrder([]), submitGrammar,
  }
}
