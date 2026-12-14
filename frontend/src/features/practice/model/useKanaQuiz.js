import { useRef, useState } from 'react'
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
  const question = questions?.[index]

  async function run(action) {
    if (requestInProgress.current) return
    requestInProgress.current = true
    retryAction.current = action
    setPending(true)
    setError(null)
    try {
      await action()
      retryAction.current = null
    } catch (failure) {
      setError(failure)
    } finally {
      requestInProgress.current = false
      setPending(false)
    }
  }

  function start(event) {
    event.preventDefault()
    const { count, ...settings } = Object.fromEntries(new FormData(event.currentTarget))
    return run(async () => {
      const result = await startQuiz(kind, { ...settings, count: Number(count) })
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
    return run(async () => {
      const result = await answerQuiz(kind, question.token, option)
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
    setError(null)
    retryAction.current = null
    setQuestions(null)
  } }
}
