import { useEffect, useRef, useState } from 'react'
import { answerQuiz, startQuiz } from '../api/kanaQuizApi.js'

export { vocabularyModes } from './quizSettings.js'

export function useKanaQuiz(kind) {
  const [questions, setQuestions] = useState(null)
  const [mode, setMode] = useState(null)
  const [index, setIndex] = useState(0)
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
    return () => { mounted.current = false }
  }, [])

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
      setMode(settings.mode)
      setIndex(0)
      setGrade(null)
      setScore(0)
      setXp(0)
      setQuestions(result.questions)
    })
  }

  function answer(option) {
    if (!question || grade) return
    return run(async (isCurrent) => {
      const result = await answerQuiz(kind, question.token, option)
      if (!isCurrent()) return
      setGrade(result)
      setScore((value) => value + Number(result.passed))
      setXp((value) => value + result.xp_awarded)
    })
  }

  function next() {
    setIndex((value) => value + 1)
    setGrade(null)
  }

  function retry() {
    return retryAction.current ? run(retryAction.current) : undefined
  }

  return { questions, question, mode, index, grade, score, xp, error, pending, start, answer, next, retry, reset: () => {
    requestVersion.current += 1
    requestInProgress.current = false
    retryAction.current = null
    setError(null)
    setPending(false)
    setQuestions(null)
  } }
}
