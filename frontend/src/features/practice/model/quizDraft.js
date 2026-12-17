import { vocabularyModes } from './quizSettings.js'

export function quizDraftKey(userId, kind, game, search) {
  return /^[1-9][0-9]*$/.test(userId ?? '')
    ? `komorebi:quiz:${userId}:${kind}:${game ? 'game' : 'quiz'}:${search}` : null
}

export function readQuizDraft(key, kind) {
  if (!key) return null
  try {
    const value = JSON.parse(globalThis.sessionStorage?.getItem(key) ?? 'null')
    const modes = kind === 'vocabulary' ? vocabularyModes.map(([id]) => id) : ['READ', 'LISTEN']
    if (!value || !modes.includes(value.mode) || !Array.isArray(value.questions) ||
      ![5, 10, 20].includes(value.questions.length) || !Number.isInteger(value.index) ||
      value.index < 0 || value.index > value.questions.length || !Array.isArray(value.answers) ||
      value.answers.length !== value.questions.length) return null
    const questions = value.questions
    if (questions.some((question) => !question || typeof question.token !== 'string' ||
      !question.token.length || question.token.length > 2048 ||
      !(question.prompt === null || typeof question.prompt === 'string') ||
      !(question.audio_glyph === null || typeof question.audio_glyph === 'string') ||
      !(question.prompt?.trim() || question.audio_glyph?.trim()) ||
      (kind === 'vocabulary' && !(question.audio_reading === null || typeof question.audio_reading === 'string')) ||
      (kind === 'vocabulary' && !(question.audio_key === null || typeof question.audio_key === 'string')) ||
      !Array.isArray(question.options) || question.options.length !== 4 ||
      question.options.some((option) => typeof option !== 'string')) ||
      new Set(questions.map(({ token }) => token)).size !== questions.length ||
      value.answers.some((option, index) => index > value.index ? option !== null :
        option === null ? index < value.index : !Number.isInteger(option) || option < 0 || option > 3)) return null
    // Store choices and signed tickets only. Grades and XP must be read from the server again.
    return { questions, mode: value.mode, index: value.index, answers: value.answers }
  } catch { return null }
}

export function writeQuizDraft(key, value) {
  if (!key) return false
  try {
    if (value) globalThis.sessionStorage.setItem(key, JSON.stringify(value))
    else globalThis.sessionStorage.removeItem(key)
    return true
  } catch { return false }
}
