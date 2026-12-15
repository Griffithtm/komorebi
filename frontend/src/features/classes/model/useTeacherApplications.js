import { useEffect, useRef, useState } from 'react'
import {
  changeTeacherStatus, decideTeacherApplication, getOwnTeacherApplication, getTeacherApplicationForReview,
  listManagedTeachers, listTeacherApplicationsForReview, submitTeacherApplication, withdrawTeacherApplication,
} from '../api/teacherApplicationsApi.js'

const idle = { busy: false, error: null, notice: '' }

function useApplicationQuery(load, argKey, argValue) {
  const [revision, setRevision] = useState(0)
  const [result, setResult] = useState(null)
  useEffect(() => {
    if (argKey === '') return undefined
    const controller = new AbortController()
    load(argValue, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setResult({ argKey, revision, data, error: null })
      })
      .catch((error) => {
        if (!controller.signal.aborted) setResult({ argKey, revision, data: null, error })
      })
    return () => controller.abort()
  }, [load, argKey, revision])

  const available = result?.argKey === argKey && result?.revision === revision
  return {
    loading: !available,
    data: available ? result.data : null,
    error: available ? result.error : null,
    refresh: () => setRevision((value) => value + 1),
    replace: (data) => setResult({ argKey, revision, data, error: null }),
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

  return {
    mutation, run,
    clear: () => { if (!pending.current) setMutation(idle) },
  }
}

export function useOwnTeacherApplication() {
  const own = useApplicationQuery(getOwnTeacherApplication, 'own', null)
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
  const [statusFilter, setStatusFilter] = useState('PENDING')
  const [query, setQuery] = useState('')
  const [decisionValue, setDecisionValue] = useState('')
  const filterKey = `${statusFilter}::${query}`
  const pending = useApplicationQuery(listTeacherApplicationsForReview, filterKey, { status: statusFilter, q: query })
  const detail = useApplicationQuery(getTeacherApplicationForReview, id, id)
  const { mutation, run } = useApplicationMutation()

  function decide(event) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const decision = String(fields.get('decision') ?? '')
    const reason = String(fields.get('reason') ?? '').trim() || null
    if (decision === 'REJECTED' && !reason) return undefined
    return run(() => decideTeacherApplication(id, decision, reason), () => {
      select('')
      setDecisionValue('')
      pending.refresh()
    }, decision === 'APPROVED' ? 'Đã duyệt đơn và cấp quyền giáo viên.' : 'Đã từ chối đơn.')
  }

  return {
    id, select, statusFilter, setStatusFilter, query, setQuery,
    decisionValue, setDecisionValue, pending, detail, mutation, decide,
  }
}

export function useTeacherManagement() {
  const [selectedId, setSelectedId] = useState('')
  const list = useApplicationQuery(listManagedTeachers, null)
  const { mutation, run, clear } = useApplicationMutation()
  const selected = list.data?.find((teacher) => teacher.id === selectedId)

  function select(id) {
    clear()
    setSelectedId(id)
  }

  function change(event) {
    event.preventDefault()
    if (!selected) return
    const reason = String(new FormData(event.currentTarget).get('reason') ?? '').trim() || null
    const suspend = selected.status === 'APPROVED'
    return run(() => changeTeacherStatus(selected.id, suspend ? 'SUSPEND' : 'RESTORE', reason), (updated) => {
      list.replace(list.data.map((teacher) => teacher.id !== selectedId ? teacher : {
        ...teacher, status: updated.status, decided_at: updated.decided_at, decision_reason: updated.decision_reason,
      }))
      setSelectedId('')
    }, suspend ? 'Đã tạm ngưng giáo viên và lưu trữ các lớp đang hoạt động.'
      : 'Đã khôi phục quyền giáo viên. Các lớp vẫn ở trạng thái lưu trữ.')
  }

  return { list, mutation, selected, select, change }
}
