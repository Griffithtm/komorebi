import { useCallback, useEffect, useRef, useState } from 'react'
import {
  archiveExam, archiveGrammarVersion, cloneExam, cloneQuestion, cloneQuestionGroup, createExamDraft,
  createGrammarPoint, createGrammarVersion, createQuestion, createQuestionGroup, deleteExamDraft,
  deleteGrammarVersion, getGrammarPoint, listAuthoringExams, listGrammar, listQuestionGroups, listQuestions,
  createQuestionTopic, listQuestionTopics, renameQuestionTopic, publishExam, publishGrammarVersion, updateExamDraft, updateGrammarVersion, updateQuestion, updateQuestionGroup,
} from '../api/authoringApi.js'

const emptyData = { grammar: [], questions: [], groups: [], topics: [], exams: [] }

export function useAuthoring(screen) {
  const [revision, setRevision] = useState(0)
  const [outcome, setOutcome] = useState(null)
  const [grammarId, setGrammarId] = useState('')
  const [grammarOutcome, setGrammar] = useState(null)
  const [message, setMessage] = useState(null)
  const [busy, setBusy] = useState(false)
  const submitting = useRef(false)
  const examBank = useRef(null)
  const dataKey = screen + ':' + revision
  const grammarKey = grammarId + ':' + revision

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    const requests = screen === 'grammar-editor'
      ? listGrammar({ signal }).then((grammar) => ({ ...emptyData, grammar }))
      : screen === 'question-bank'
        ? Promise.all([listQuestions({ signal }), listQuestionGroups({ signal }), listQuestionTopics({ signal })])
          .then(([questions, groups, topics]) => ({ ...emptyData, questions, groups, topics }))
        : Promise.all([
          examBank.current ?? Promise.all([listQuestions({ signal }), listQuestionGroups({ signal }), listQuestionTopics({ signal })]),
          listAuthoringExams({ signal }),
        ]).then(([bank, exams]) => {
          if (!signal.aborted) examBank.current = bank
          const [questions, groups, topics] = bank
          return { ...emptyData, questions, groups, topics, exams }
        })
    requests.then(
      (value) => { if (!signal.aborted) setOutcome({ key: dataKey, value }) },
      (error) => { if (!signal.aborted) setOutcome({ key: dataKey, error }) },
    )
    return () => controller.abort()
  }, [screen, dataKey])

  useEffect(() => {
    if (!grammarId) {
      setGrammar(null)
      return undefined
    }
    const controller = new AbortController()
    const { signal } = controller
    getGrammarPoint(grammarId, signal).then(
      (value) => { if (!signal.aborted) setGrammar({ key: grammarKey, value }) },
      (error) => { if (!signal.aborted) setGrammar({ key: grammarKey, error }) },
    )
    return () => controller.abort()
  }, [grammarId, grammarKey])

  const refresh = useCallback(() => {
    examBank.current = null
    setRevision((value) => value + 1)
  }, [])

  async function perform(action, success, onSuccess) {
    if (submitting.current) return false
    submitting.current = true
    setBusy(true)
    setMessage(null)
    try {
      const result = await action()
      onSuccess?.(result)
      setMessage({ success: true, text: success })
      if (screen === 'exam-editor') setRevision((value) => value + 1)
      else refresh()
      return true
    } catch (error) {
      setMessage({ success: false, text: error.message, status: error.status })
      return false
    } finally {
      submitting.current = false
      setBusy(false)
    }
  }

  const refreshing = Boolean(outcome?.value && outcome.key.startsWith(screen + ':') && outcome.key !== dataKey)
  const data = outcome?.key === dataKey || refreshing ? outcome.value : null
  const loadError = outcome?.key === dataKey ? outcome.error : null
  const grammar = grammarOutcome?.key === grammarKey ? grammarOutcome.value : null
  const grammarError = grammarOutcome?.key === grammarKey ? grammarOutcome.error : null

  return {
    data, loadError, grammar, grammarError, grammarId, message, busy: busy || refreshing, refresh,
    selectGrammar: (id) => { setGrammarId(id); setMessage(null) },
    createGrammarPoint: (body) => perform(() => createGrammarPoint(body), 'Đã tạo điểm ngữ pháp và bản nháp.', (result) => setGrammarId(result.id)),
    createGrammarVersion: (body) => perform(() => createGrammarVersion(grammarId, body), 'Đã tạo phiên bản nháp.'),
    updateGrammarVersion: ({ versionNo, body }) => perform(
      () => updateGrammarVersion({ id: grammarId, versionNo, body }), 'Đã lưu phiên bản nháp.',
    ),
    deleteGrammarVersion: (versionNo) => perform(
      () => deleteGrammarVersion({ id: grammarId, versionNo }), 'Đã xóa bản nháp.',
    ),
    publishGrammarVersion: (versionNo) => perform(
      () => publishGrammarVersion({ id: grammarId, versionNo }), 'Đã đăng phiên bản vào hàng chờ hậu kiểm.',
    ),
    archiveGrammarVersion: (versionNo) => perform(
      () => archiveGrammarVersion({ id: grammarId, versionNo }), 'Đã lưu trữ phiên bản.',
    ),
    createQuestionTopic: (body, onSuccess) => perform(() => createQuestionTopic(body), 'Đã tạo chủ đề.', onSuccess),
    renameQuestionTopic: (id, body, onSuccess) => perform(() => renameQuestionTopic({ id, body }), 'Đã đổi tên chủ đề.', onSuccess),
    createQuestion: (body, onSuccess) => perform(() => createQuestion(body), 'Đã tạo câu hỏi.', onSuccess),
    updateQuestion: ({ id, body }, onSuccess) => perform(() => updateQuestion({ id, body }), 'Đã cập nhật câu hỏi.', onSuccess),
    cloneQuestion: ({ id, body }, onSuccess) => perform(() => cloneQuestion({ id, body }), 'Đã nhân bản câu hỏi.', onSuccess),
    createQuestionGroup: (body, onSuccess) => perform(() => createQuestionGroup(body), 'Đã tạo nhóm câu hỏi.', onSuccess),
    updateQuestionGroup: ({ id, body }, onSuccess) => perform(() => updateQuestionGroup({ id, body }), 'Đã cập nhật nhóm câu hỏi.', onSuccess),
    cloneQuestionGroup: (id, onSuccess) => perform(() => cloneQuestionGroup(id), 'Đã nhân bản nhóm và các câu chưa bị gỡ.', onSuccess),
    createExamDraft: (body, onSuccess) => perform(() => createExamDraft(body), 'Đã tạo đề nháp.', onSuccess),
    updateExamDraft: ({ id, body }, onSuccess) => perform(() => updateExamDraft({ id, body }), 'Đã lưu đề nháp.', onSuccess),
    deleteExamDraft: (id) => perform(() => deleteExamDraft(id), 'Đã xóa đề nháp.'),
    cloneExam: ({ id, body }, onSuccess) => perform(() => cloneExam({ id, body }), 'Đã nhân bản đề thành bản nháp.', onSuccess),
    publishExam: (id) => perform(() => publishExam(id), 'Đã đăng đề vào hàng chờ hậu kiểm.'),
    archiveExam: (id) => perform(() => archiveExam(id), 'Đã lưu trữ đề.'),
  }
}
