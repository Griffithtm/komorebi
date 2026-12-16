import { useState } from 'react'

const questions = {
  kana: [
    ['あ', 'a', 'i', 'u', 'e'],
    ['ウ', 'u', 'o', 'e', 'a'],
    ['カ', 'ka', 'sa', 'na', 'ta'],
    ['き', 'ki', 'chi', 'ri', 'ni'],
    ['す', 'su', 'tsu', 'nu', 'mu'],
    ['セ', 'se', 'ze', 'ke', 'me'],
    ['つ', 'tsu', 'su', 'nu', 'ru'],
    ['ト', 'to', 'do', 'ko', 'no'],
    ['ぬ', 'nu', 'ne', 'mu', 'me'],
    ['モ', 'mo', 'yo', 'no', 'ro'],
  ],
  kanji: [
    ['学', 'học', 'viết', 'đọc', 'nói'],
    ['山', 'núi', 'sông', 'biển', 'rừng'],
    ['水', 'nước', 'lửa', 'đất', 'gió'],
    ['火', 'lửa', 'mây', 'mưa', 'tuyết'],
    ['木', 'cây', 'đá', 'kim loại', 'bút'],
    ['川', 'sông', 'núi', 'đường', 'cánh đồng'],
    ['雨', 'mưa', 'gió', 'mây', 'tuyết'],
    ['犬', 'chó', 'mèo', 'chim', 'ngựa'],
    ['車', 'xe', 'nhà', 'thuyền', 'cầu'],
    ['月', 'mặt trăng', 'ngôi sao', 'mặt trời', 'bầu trời'],
  ],
}

const rounds = 2

function shuffled(items) {
  const result = [...items]
  for (let index = result.length - 1; index > 0; index -= 1) {
    const pick = Math.floor(Math.random() * (index + 1))
    const selected = result[pick]
    result[pick] = result[index]
    result[index] = selected
  }
  return result
}

export function useClassGame() {
  const [count, setCount] = useState(2)
  const [mode, setMode] = useState('kana')
  const [session, setSession] = useState(null)
  const question = session?.questions[session.index]
  const turn = session && session.index % session.scores.length
  const round = session && Math.floor(session.index / session.scores.length) + 1

  function begin() {
    const selected = shuffled(questions[mode]).slice(0, count * rounds).map(([glyph, answer, ...distractors]) =>
      ({ glyph, answer, choices: shuffled([answer, ...distractors]) }))
    setSession({ mode, questions: selected, index: 0, scores: Array(count).fill(0), feedback: '' })
  }

  return {
    count, mode, session, question, turn, round, rounds,
    changeCount: (event) => setCount(Number(event.target.value)),
    changeMode: (event) => setMode(event.target.value),
    begin,
    reset: () => setSession(null),
    answer(value) {
      setSession((last) => {
        const current = last?.questions[last.index]
        if (!current || last.feedback || !current.choices.includes(value)) return last
        const correct = current.answer === value
        const nextTeam = last.index % last.scores.length
        return { ...last,
          scores: last.scores.map((score, index) => index === nextTeam && correct ? score + 1 : score),
          choice: value, feedback: correct ? 'Đúng.' : 'Sai. Đáp án: ' + current.answer,
        }
      })
    },
    advance: () => setSession((last) => last?.feedback ? { ...last, index: last.index + 1, choice: null, feedback: '' } : last),
  }
}
