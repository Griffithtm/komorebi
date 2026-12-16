import { useEffect, useRef, useState } from 'react'
import { answerQuiz, startQuiz } from '../api/kanaQuizApi.js'
import { readQuizDraft, writeQuizDraft } from './quizDraft.js'

export { vocabularyModes } from './quizSettings.js'

export function useKanaQuiz(kind, storageKey = null) {
  const [saved] = useState(() => readQuizDraft(storageKey, kind))
  const draft = useRef(saved)
  const [storageFailed, setStorageFailed] = useState(false)
  const [restoring, setRestoring] = useState(Boolean(saved?.answers.some((option) => option !== null)))
  const [questions, setQuestions] = useState(saved?.questions ?? null)
  const [mode, setMode] = useState(saved?.mode ?? null)
  const [index, setIndex] = useState(saved?.index ?? 0)
  const [grade, setGrade] = useState(null)
  const [score, setScore] = useState(0)
  const [xp, setXp] = useState(0)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState(null)
  const requestInProgress = useRef(false)
  const retryAction = useRef(null)
  const requestVersion = useRef(0)
  const mounted = useRef(true)
  const question = questions?.[index]

  useEffect(() => {
    mounted.current = true
    if (saved?.answers.some((option) => option !== null)) run(async (isCurrent) => {
      let restoredScore = 0, restoredXp = 0, restoredGrade = null
      for (let i = 0; i < saved.answers.length; i++) {
        if (!isCurrent()) return
        if (saved.answers[i] === null) continue
        const result = await answerQuiz(kind, saved.questions[i].token, saved.answers[i])
        if (!isCurrent()) return
        restoredScore += Number(result.passed)
        restoredXp += result.xp_awarded
        if (i === saved.index) restoredGrade = result
      }
      setScore(restoredScore)
      setXp(restoredXp)
      setGrade(restoredGrade)
      setRestoring(false)
    })
    return () => { mounted.current = false }
  }, [])

  function persist(value) {
    draft.current = value
    if (storageKey) setStorageFailed(!writeQuizDraft(storageKey, value))
  }

  async function run(action) {
    if (requestInProgress.current) return
    const version = requestVersion.current + 1
    requestVersion.current = version
    requestInProgress.current = true
    retryAction.current = action
    setPending(true)
    setError(null)
    const isCurrent = () => mounted.current && requestVersion.current === version
    try {
      await action(isCurrent)
      if (isCurrent()) retryAction.current = null
    } catch (failure) {
      if (isCurrent()) setError(failure)
    } finally {
      if (requestVersion.current === version) {
        requestInProgress.current = false
        if (mounted.current) setPending(false)
      }
    }
  }

  function start(event) {
    event.preventDefault()
    const { count, ...settings } = Object.fromEntries(new FormData(event.currentTarget))
    return run(async (isCurrent) => {
      const result = await startQuiz(kind, { ...settings, count: Number(count) })
      if (!isCurrent()) return
      // Count and renderability are readiness checks, separate from the response schema.
      if (result.questions.length !== Number(count))
        throw new Error('Số câu hỏi nhận được không khớp với số câu đã chọn.')
      if (result.questions.some((question) => !(question.prompt ? question.prompt.trim() : question.audio_glyph?.trim())))
        throw new Error('Câu hỏi chưa có nội dung để hiển thị hoặc nghe.')
      persist({ questions: result.questions, mode: settings.mode, index: 0, answers: result.questions.map(() => null) })
      setMode(settings.mode)
      setIndex(0)
      setGrade(null)
      setScore(0)
      setXp(0)
      setQuestions(result.questions)
    })
  }

  function answer(option) {
    if (!question || grade || restoring || requestInProgress.current) return
    if (draft.current) persist({ ...draft.current,
      answers: draft.current.answers.map((value, i) => i === index ? option : value) })
    return run(async (isCurrent) => {
      const result = await answerQuiz(kind, question.token, option)
      if (!isCurrent()) return
      setGrade(result)
      setScore((value) => value + Number(result.passed))
      setXp((value) => value + result.xp_awarded)
    })
  }

  function next() {
    if (!grade || requestInProgress.current) return
    if (draft.current) persist({ ...draft.current, index: index + 1 })
    setIndex((value) => value + 1)
    setGrade(null)
  }

  function retry() {
    return retryAction.current ? run(retryAction.current) : undefined
  }

  return { questions, question, mode, index, grade, score, xp, error, pending, restoring, storageFailed,
    selectedOption: draft.current?.answers[index] ?? null, start, answer, next, retry, reset: () => {
    requestVersion.current += 1
    requestInProgress.current = false
    retryAction.current = null
    setError(null)
    setPending(false)
    setRestoring(false)
    persist(null)
    setQuestions(null)
  } }
}
