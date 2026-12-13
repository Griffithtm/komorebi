import { useEffect, useRef, useState } from 'react'
import { changeAssignmentDeadline, closeAssignment, createAssignment, listAssignmentContent, listAssignments } from '../api/assignmentsApi.js'
import { vietnamLocalToIso } from './classView.js'

export const liveAssignmentTypes = {
  KANA_SET: 'Bộ kana', KANJI_SET: 'Bộ kanji', GRAMMAR_SET: 'Bộ ngữ pháp', EXAM: 'Đề JLPT trong kho',
}

export const submissionStatusLabels = {
  NOT_STARTED: 'Chưa làm', IN_PROGRESS: 'Đang làm', SUBMITTED: 'Đã nộp', MISSED: 'Bỏ lỡ',
}

const loading = { loading: true, items: [], error: null }
const idle = { busy: false, message: '', error: null }

export function useAssignmentList(role) {
  const [state, setState] = useState(loading)
  const [revision, setRevision] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    listAssignments(role, controller.signal)
      .then(({ items }) => {
        if (!controller.signal.aborted) setState({ loading: false, items, error: null })
      })
      .catch((error) => {
        if (!controller.signal.aborted) setState({ loading: false, items: [], error })
      })
    return () => controller.abort()
  }, [role, revision])

  return {
    ...state,
    retry: () => {
      setState(loading)
      setRevision((value) => value + 1)
    },
    upsert: (assignment) => setState((current) => ({ ...current, items: current.items.some(({ id }) => id === assignment.id)
      ? current.items.map((item) => item.id === assignment.id ? assignment : item)
      : [assignment, ...current.items],
    })),
  }
}

export function useAssignmentContent() {
  const [filters, setFilters] = useState({ type: 'KANA_SET', query: '' })
  const [selected, setSelected] = useState([])
  const [state, setState] = useState(loading)
  useEffect(() => {
    const controller = new AbortController()
    listAssignmentContent(filters.type, filters.query, controller.signal)
      .then(({ items }) => {
        if (!controller.signal.aborted) setState({ loading: false, items, error: null })
      })
      .catch((error) => {
        if (!controller.signal.aborted) setState({ loading: false, items: [], error })
      })
    return () => controller.abort()
  }, [filters])

  return {
    ...state, selected,
    type: filters.type,
    changeType: (event) => {
      setState(loading)
      setSelected([])
      setFilters({ type: event.target.value, query: '' })
    },
    search: (event) => {
      event.preventDefault()
      const value = new FormData(event.currentTarget).get('search')
      setState(loading)
      setFilters((current) => ({ ...current, query: String(value ?? '').trim() }))
    },
    retry: () => {
      setState(loading)
      setFilters((current) => ({ ...current }))
    },
    toggle: (item) => setSelected((current) => {
      if (current.some(({ id }) => id === item.id)) return current.filter(({ id }) => id !== item.id)
      if (filters.type === 'EXAM') return [item]
      return current.length < 100 ? [...current, item] : current
    }),
    clear: () => setSelected([]),
  }
}

export function useAssignmentMutations(onChange) {
  const [feedback, setFeedback] = useState(idle)
  const pending = useRef(false)

  async function run(operation, message, after) {
    if (pending.current) return
    pending.current = true
    setFeedback({ ...idle, busy: true })
    try {
      onChange(await operation())
      after?.()
      setFeedback({ ...idle, message })
    } catch (error) {
      setFeedback({ ...idle, error: error.message })
    } finally {
      pending.current = false
    }
  }

  function deadline(fields) {
    const dueAt = vietnamLocalToIso(String(fields.get('deadline') ?? ''))
    if (!dueAt || Date.parse(dueAt) <= Date.now()) throw new Error('Hạn nộp phải ở tương lai theo giờ Việt Nam.')
    return dueAt
  }

  function create(event, classId, type, selected, clear) {
    event.preventDefault()
    const form = event.currentTarget
    const fields = new FormData(form)
    return run(() => {
      if (!selected.length) throw new Error('Chọn nội dung trước khi giao bài.')
      const title = String(fields.get('title') ?? '').trim()
      if (!title) throw new Error('Nhập tên bài giao.')
      return createAssignment(classId, {
        title, type, due_at: deadline(fields),
        ...(type === 'EXAM' ? { exam_id: selected[0].id } : { item_ids: selected.map(({ id }) => id) }),
      })
    }, 'Đã giao bài cho lớp.', () => { form.reset(); clear() })
  }

  function edit(event, assignment) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    return run(() => changeAssignmentDeadline(assignment.class_id, assignment.id, deadline(fields)), 'Đã đổi hạn nộp.')
  }

  return {
    feedback, create, edit,
    close: (assignment, after) => run(() => closeAssignment(assignment.class_id, assignment.id), 'Đã đóng bài giao.', after),
  }
}
