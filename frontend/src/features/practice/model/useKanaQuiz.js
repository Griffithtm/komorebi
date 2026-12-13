import { useRef, useState } from 'react'
import { answerQuiz, startQuiz } from '../api/kanaQuizApi.js'

export const vocabularyModes = [
  ['KANJI_MEANING', 'Xem kanji, chọn nghĩa'],
  ['WORD_READING', 'Xem từ có kanji, chọn cách đọc'],
  ['WORD_MEANING', 'Xem từ, chọn nghĩa'],
  ['MEANING_WORD', 'Xem nghĩa, chọn từ'],
  ['LISTEN_WORD', 'Nghe, chọn từ'],
]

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
  const question = questions?.[index]

  async function run(action) {
    if (requestInProgress.current) return
    requestInProgress.current = true
    setPending(true)
    setError(null)
    try {
      await action()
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

  return { questions, question, mode, index, grade, score, xp, error, pending, start, answer, next, reset: () => {
    setError(null)
    setQuestions(null)
  } }
}
