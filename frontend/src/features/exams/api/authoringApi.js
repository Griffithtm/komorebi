import { httpClient } from '../../../shared/api/httpClient.js'

const root = '/api/v1/content'
const encoded = (id) => encodeURIComponent(id)
const json = (method, body, signal) => ({
  method,
  signal,
  headers: { 'Content-Type': 'application/json' },
  ...(body === undefined ? {} : { body: JSON.stringify(body) }),
})

async function items(path, signal) {
  const result = await httpClient(path, { signal })
  if (!Array.isArray(result?.items)) throw new Error('Máy chủ trả danh sách nội dung không hợp lệ.')
  return result.items
}

function query(path, values) {
  const params = new URLSearchParams()
  Object.entries(values).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') params.set(key, String(value))
  })
  return path + (params.size ? '?' + params : '')
}

export const listGrammar = ({ level, status, signal } = {}) =>
  items(query(root + '/grammar', { level, status }), signal)
export const createGrammarPoint = (body) =>
  httpClient(root + '/grammar', json('POST', body))
export const getGrammarPoint = (id, signal) =>
  httpClient(root + '/grammar/' + encoded(id), { signal })
export const createGrammarVersion = (id, body) =>
  httpClient(root + '/grammar/' + encoded(id) + '/versions', json('POST', body))
export const updateGrammarVersion = ({ id, versionNo, body }) =>
  httpClient(root + '/grammar/' + encoded(id) + '/versions/' + encoded(versionNo), json('PUT', body))
export const deleteGrammarVersion = ({ id, versionNo }) =>
  httpClient(root + '/grammar/' + encoded(id) + '/versions/' + encoded(versionNo), { method: 'DELETE' })
export const publishGrammarVersion = ({ id, versionNo }) =>
  httpClient(root + '/grammar/' + encoded(id) + '/versions/' + encoded(versionNo) + '/publish', { method: 'POST' })
export const archiveGrammarVersion = ({ id, versionNo }) =>
  httpClient(root + '/grammar/' + encoded(id) + '/versions/' + encoded(versionNo) + '/archive', { method: 'POST' })

export const listQuestions = ({ level, section, questionGroupId, questionTopicId, includeHidden, signal } = {}) =>
  items(query(root + '/questions', {
    level,
    section,
    question_topic_id: questionTopicId,
    question_group_id: questionGroupId,
    include_hidden: includeHidden ? true : undefined,
  }), signal)
export const createQuestion = (body) =>
  httpClient(root + '/questions', json('POST', body))
export const updateQuestion = ({ id, body }) =>
  httpClient(root + '/questions/' + encoded(id), json('PUT', body))
export const cloneQuestion = ({ id, body }) =>
  httpClient(root + '/questions/' + encoded(id) + '/clone', json('POST', body))

export const listQuestionGroups = ({ level, section, includeHidden, signal } = {}) =>
  items(query(root + '/question-groups', {
    level,
    section,
    include_hidden: includeHidden ? true : undefined,
  }), signal)
export const createQuestionGroup = (body) =>
  httpClient(root + '/question-groups', json('POST', body))
export const getQuestionGroup = (id, signal) =>
  httpClient(root + '/question-groups/' + encoded(id), { signal })
export const updateQuestionGroup = ({ id, body }) =>
  httpClient(root + '/question-groups/' + encoded(id), json('PUT', body))
export const cloneQuestionGroup = (id) =>
  httpClient(root + '/question-groups/' + encoded(id) + '/clone', json('POST'))

export const listAuthoringExams = ({ level, examType, status, signal } = {}) =>
  items(query(root + '/exams', { level, exam_type: examType, status }), signal)
export const createExamDraft = (body) =>
  httpClient(root + '/exams', json('POST', body))
export const getExamDraft = (id, signal) =>
  httpClient(root + '/exams/' + encoded(id), { signal })
export const updateExamDraft = ({ id, body }) =>
  httpClient(root + '/exams/' + encoded(id), json('PUT', body))
export const deleteExamDraft = (id) =>
  httpClient(root + '/exams/' + encoded(id), { method: 'DELETE' })
export const cloneExam = ({ id, body }) =>
  httpClient(root + '/exams/' + encoded(id) + '/clone', json('POST', body))
export const publishExam = (id) =>
  httpClient(root + '/exams/' + encoded(id) + '/publish', { method: 'POST' })
export const archiveExam = (id) =>
  httpClient(root + '/exams/' + encoded(id) + '/archive', { method: 'POST' })

export const listQuestionTopics = ({ level, signal } = {}) => items(query(root + '/question-topics', { level }), signal)
export const createQuestionTopic = (body) => httpClient(root + '/question-topics', json('POST', body))
export const renameQuestionTopic = ({ id, body }) => httpClient(root + '/question-topics/' + encoded(id), json('PUT', body))
