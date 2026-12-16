import { useEffect, useRef, useState } from 'react'
import { changeClassroom, joinClassroom, leaveClassroom, listClassrooms, saveClassroom } from '../api/classesApi.js'

export function useLiveClassrooms(role, initialClass = '') {
  const [items, setItems] = useState([])
  const [selected, setSelected] = useState(initialClass)
  const [state, setState] = useState({ loading: true, error: null })
  const [feedback, setFeedback] = useState({ busy: '', message: '', error: null })
  const [retry, setRetry] = useState(0)
  const busy = useRef(false)

  useEffect(() => {
    const controller = new AbortController()
    setState({ loading: true, error: null })
    listClassrooms(role, controller.signal)
      .then(({ items }) => {
        if (controller.signal.aborted) return
        setItems(items)
        setState({ loading: false, error: null })
      })
      .catch((error) => {
        if (controller.signal.aborted) return
        setState({ loading: false, error })
      })
    return () => controller.abort()
  }, [role, retry])

  const active = items.find(({ id }) => id === selected) ?? items[0]

  async function perform(action, operation, onSuccess, message) {
    if (busy.current || state.loading) return
    busy.current = true
    setFeedback({ busy: action, message: '', error: null })
    try {
      const result = await operation()
      onSuccess(result)
      setFeedback({ busy: '', message, error: null })
      return true
    } catch (error) {
      setFeedback({ busy: '', message: '', error })
      return false
    } finally {
      busy.current = false
    }
  }

  function upsert(classroom) {
    setItems((previous) => previous.some(({ id }) => id === classroom.id)
      ? previous.map((item) => item.id === classroom.id ? classroom : item)
      : [classroom, ...previous])
    setSelected(classroom.id)
  }

  function save(event, id) {
    event.preventDefault()
    const form = event.currentTarget
    const fields = new FormData(form)
    const details = { name: String(fields.get('name')).trim(), description: String(fields.get('description')).trim() || null }
    return perform(id ? 'edit' : 'create', () => saveClassroom(details, id), (classroom) => {
      upsert(classroom)
      if (!id) form.reset()
    }, id ? 'Đã lưu thông tin lớp.' : 'Đã tạo lớp.')
  }

  function join(event) {
    event.preventDefault()
    const form = event.currentTarget
    const fields = new FormData(form)
    const code = String(fields.get('code')).trim().toUpperCase()
    return perform('join', () => joinClassroom(code, fields.has('consent')), (classroom) => {
      upsert(classroom)
      form.reset()
    }, 'Đã tham gia lớp.')
  }

  return {
    items,
    active,
    select: setSelected,
    updateMemberCount: (id, count) => setItems((previous) => previous.map((item) =>
      item.id === id ? { ...item, member_count: count } : item)),
    state,
    feedback,
    reload: () => {
      setFeedback({ busy: '', message: '', error: null })
      setRetry((previous) => previous + 1)
    },
    save,
    join,
    leave: (id) => perform('leave', () => leaveClassroom(id), () => {
      setItems((previous) => previous.filter((item) => item.id !== id))
    }, 'Đã rời lớp.'),
    rotate: (id) => perform('rotate', () => changeClassroom(id, 'join-code'), upsert, 'Đã đổi mã tham gia. Mã cũ hết hiệu lực.'),
    archive: (id) => perform('archive', () => changeClassroom(id, 'archive'), upsert, 'Đã lưu trữ lớp và đóng các bài giao đang mở.'),
    restore: (id) => perform('restore', () => changeClassroom(id, 'restore'), upsert, 'Đã khôi phục lớp. Bài giao đã đóng vẫn giữ nguyên.'),
  }
}
