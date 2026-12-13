import { useState } from 'react'

const questions = [
  { glyph: 'あ', choices: ['a', 'i', 'u'], answer: 'a' },
  { glyph: '学', choices: ['trường', 'học', 'sách'], answer: 'học' },
  { glyph: 'ウ', choices: ['o', 'e', 'u'], answer: 'u' },
  { glyph: '本', choices: ['sách', 'chữ', 'người'], answer: 'sách' },
  { glyph: 'カ', choices: ['sa', 'ka', 'na'], answer: 'ka' },
]

export function useClassGame() {
  const [count, setCount] = useState(2)
  const [session, setSession] = useState(null)
  const question = session && questions[session.index]
  const turn = session && session.index % session.scores.length
  return {
    count, changeCount: (event) => setCount(Number(event.target.value)), session, question, turn,
    begin: () => setSession({ index: 0, scores: Array(count).fill(0), feedback: '' }),
    reset: () => setSession(null),
    answer(value) {
      setSession((last) => {
        const current = questions[last.index]
        if (!current || last.feedback) return last
        const correct = current.answer === value
        return { ...last,
          scores: last.scores.map((score, index) => index === turn && correct ? score + 1 : score),
          feedback: correct ? 'Đúng.' : 'Sai. Đáp án: ' + current.answer,
        }
      })
    },
    advance: () => setSession((last) => ({ ...last, index: last.index + 1, feedback: '' })),
  }
}
