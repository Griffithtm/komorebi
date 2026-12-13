import { useEffect, useRef, useState } from 'react'
import {
  decideTeacherApplication, getOwnTeacherApplication, getTeacherApplicationForReview,
  listTeacherApplicationsForReview, submitTeacherApplication, withdrawTeacherApplication,
} from '../api/teacherApplicationsApi.js'

const idle = { busy: false, error: null, notice: '' }

function useApplicationQuery(load, id) {
  const [revision, setRevision] = useState(0)
  const [result, setResult] = useState(null)
  useEffect(() => {
    if (id === '') return undefined
    const controller = new AbortController()
    load(id, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setResult({ id, revision, data, error: null })
      })
      .catch((error) => {
        if (!controller.signal.aborted) setResult({ id, revision, data: null, error })
      })
    return () => controller.abort()
  }, [load, id, revision])

  const available = result?.id === id && result?.revision === revision
  return {
    loading: !available,
    data: available ? result.data : null,
    error: available ? result.error : null,
    refresh: () => setRevision((value) => value + 1),
    replace: (data) => setResult({ id, revision, data, error: null }),
  }
}

function useApplicationMutation() {
  const [mutation, setMutation] = useState(idle)
  const pending = useRef(false)

  async function run(operation, onSuccess, notice) {
    if (pending.current) return
    pending.current = true
    setMutation({ ...idle, busy: true })
    try {
      onSuccess(await operation())
      setMutation({ ...idle, notice })
    } catch (error) {
      setMutation({ ...idle, error })
    } finally {
      pending.current = false
    }
  }

  return { mutation, run }
}

export function useOwnTeacherApplication() {
  const own = useApplicationQuery(getOwnTeacherApplication, null)
  const { mutation, run } = useApplicationMutation()

  function submit(event) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const text = (name) => String(fields.get(name) ?? '').trim()
    const details = {
      experience: text('experience'), certificate: text('certificate') || null,
      specialty: text('specialty'), region: text('region'), contact_channel: text('contact_channel'),
      is_experience_public: fields.has('is_experience_public'), is_certificate_public: fields.has('is_certificate_public'),
      is_contact_public: fields.has('is_contact_public'),
    }
    return run(() => submitTeacherApplication(details), own.replace, 'Đã nộp đơn giáo viên.')
  }

  return {
    ...own, mutation, submit,
    withdraw: () => run(() => withdrawTeacherApplication(own.data?.id), own.replace, 'Đã rút đơn giáo viên.'),
  }
}

export function useTeacherApplicationReview() {
  const [id, select] = useState('')
  const pending = useApplicationQuery(listTeacherApplicationsForReview, null)
  const detail = useApplicationQuery(getTeacherApplicationForReview, id)
  const { mutation, run } = useApplicationMutation()

  function decide(event) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const decision = String(fields.get('decision') ?? '')
    const reason = String(fields.get('reason') ?? '').trim() || null
    return run(() => decideTeacherApplication(id, decision, reason), () => {
      select('')
      pending.refresh()
    }, decision === 'APPROVED' ? 'Đã duyệt đơn và cấp quyền giáo viên.' : 'Đã từ chối đơn.')
  }

  return { id, select, pending, detail, mutation, decide }
}
