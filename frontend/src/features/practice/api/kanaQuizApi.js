import { httpClient } from '../../../shared/api/httpClient.js'

function post(kind, path, data) {
  const endpoint = kind === 'vocabulary' ? '/api/v1/study/vocabulary-quiz' : '/api/v1/study/kana-quiz'
  return httpClient(endpoint + path, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data),
  })
}

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function isNullableString(value) {
  return value === null || typeof value === 'string'
}

function isQuestion(value, vocabulary) {
  return isObject(value) && typeof value.token === 'string' &&
    isNullableString(value.prompt) && isNullableString(value.audio_glyph) &&
    (!vocabulary || (isNullableString(value.audio_reading) && isNullableString(value.audio_key))) &&
    Array.isArray(value.options) && value.options.length === 4 &&
    value.options.every((option) => typeof option === 'string')
}

export async function startQuiz(kind, settings) {
  const result = await post(kind, '', settings)
  const vocabulary = kind === 'vocabulary'
  if (!isObject(result) || !Array.isArray(result.questions) ||
    !result.questions.every((question) => isQuestion(question, vocabulary)))
    throw new Error('Máy chủ trả câu hỏi quiz không hợp lệ.')

  return { questions: result.questions.map(({ token, prompt, audio_glyph, audio_reading, audio_key, options }) => ({
    token, prompt, audio_glyph, options, ...(vocabulary ? { audio_reading, audio_key } : {}),
  })) }
}

export async function answerQuiz(kind, token, option) {
  const result = await post(kind, '/answer', { token, option_index: option })
  if (!isObject(result) || typeof result.passed !== 'boolean' ||
    !Number.isInteger(result.correct_index) || result.correct_index < 0 || result.correct_index > 3 ||
    !Number.isInteger(result.xp_awarded) || ![0, 10].includes(result.xp_awarded))
    throw new Error('Máy chủ trả kết quả quiz không hợp lệ.')
  const { passed, correct_index, xp_awarded } = result
  return { passed, correct_index, xp_awarded }
}
