import { useEffect, useState } from 'react'
import { listPublishedExams } from '../api/publishedExamsApi.js'

export function usePublishedExams() {
  const [level, setLevel] = useState('N5')
  const [examType, setExamType] = useState('')
  const [revision, setRevision] = useState(0)
  const [outcome, setOutcome] = useState(null)
  const key = level + ':' + examType + ':' + revision

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    listPublishedExams({ level, examType, signal }).then(
      (items) => { if (!signal.aborted) setOutcome({ key, items }) },
      (error) => { if (!signal.aborted) setOutcome({ key, error }) },
    )
    return () => controller.abort()
  }, [level, examType, key])

  return {
    level,
    examType,
    loading: outcome?.key !== key,
    items: outcome?.key === key ? outcome.items : undefined,
    error: outcome?.key === key ? outcome.error : undefined,
    changeLevel: (event) => { setOutcome(null); setLevel(event.target.value) },
    changeExamType: (event) => { setOutcome(null); setExamType(event.target.value) },
    retry: () => setRevision((count) => count + 1),
  }
}
