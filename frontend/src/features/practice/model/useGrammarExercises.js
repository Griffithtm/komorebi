import { useEffect, useRef, useState } from 'react'
import { getGrammarExercises, submitGrammarExercises } from '../api/publishedGrammarApi.js'

export function useGrammarExercises(id, version, onSubmitted) {
  const [revision, setRevision] = useState(0)
  const [loaded, setLoaded] = useState(null)
  const [submission, setSubmission] = useState(null)
  const [result, setResult] = useState(null)
  const [submitError, setSubmitError] = useState(null)
  const [busy, setBusy] = useState(false)
  const pending = useRef(null)

  useEffect(() => {
    const controller = new AbortController()
    getGrammarExercises({ id, signal: controller.signal }).then(
      (data) => {
        if (!controller.signal.aborted && data.version_no === version)
          setLoaded({ data, revision })
        else if (!controller.signal.aborted)
          setLoaded({ error: Object.assign(new Error('Bài ngữ pháp đã có phiên bản mới.'),
            { error_code: 'GRAMMAR_VERSION_CHANGED' }), revision })
      },
      (error) => { if (!controller.signal.aborted) setLoaded({ error, revision }) },
    )
    return () => controller.abort()
  }, [id, revision, version])

  useEffect(() => () => pending.current?.abort(), [])

  async function submit(event) {
    event.preventDefault()
    if (pending.current || result) return
    const questions = loaded?.data?.questions
    if (!questions?.length) return
    const values = new FormData(event.currentTarget)
    const attempt = submission ?? {
      client_attempt_id: globalThis.crypto.randomUUID(),
      version_no: version,
      answers: questions.map(({ id: questionId }) => ({ question_id: questionId, option_no: Number(values.get(questionId)) })),
    }
    if (attempt.answers.some((item) => item.option_no < 1 || item.option_no > 4)) return
    const controller = new AbortController()
    pending.current = controller
    setSubmission(attempt)
    setSubmitError(null)
    setBusy(true)
    try {
      const saved = await submitGrammarExercises({ id, attempt, signal: controller.signal })
      if (!controller.signal.aborted) {
        setResult(saved)
        onSubmitted?.()
      }
    } catch (error) {
      if (!controller.signal.aborted) setSubmitError(error)
    } finally {
      pending.current = null
      if (!controller.signal.aborted) setBusy(false)
    }
  }

  return {
    loaded: loaded?.revision === revision ? loaded : null,
    retry: () => setRevision((current) => current + 1),
    reset: () => { setSubmission(null); setSubmitError(null); setResult(null) },
    result, submit, submitError, busy, submission,
  }
}
