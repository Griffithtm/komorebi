import { httpClient } from '../../../shared/api/httpClient.js'

function post(kind, path, data) {
  const endpoint = kind === 'vocabulary' ? '/api/v1/study/vocabulary-quiz' : '/api/v1/study/kana-quiz'
  return httpClient(endpoint + path, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data),
  })
}

export const startQuiz = (kind, settings) => post(kind, '', settings)
export const answerQuiz = (kind, token, option) => post(kind, '/answer', { token, option_index: option })
