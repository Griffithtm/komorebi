import { useEffect, useRef, useState } from 'react'
import { listClassMembers, removeClassMember, unblockClassMember } from '../api/classesApi.js'

const loading = { loading: true, items: [], error: null }
const idle = { busy: false, message: '', error: null }

export function useClassMembers(classId, onMemberCountChange) {
  const [state, setState] = useState(loading)
  const [feedback, setFeedback] = useState(idle)
  const [revision, setRevision] = useState(0)
  const pending = useRef(false)

  useEffect(() => {
    const controller = new AbortController()
    listClassMembers(classId, controller.signal)
      .then(({ items }) => {
        if (!controller.signal.aborted) setState({ loading: false, items, error: null })
      })
      .catch((error) => {
        if (!controller.signal.aborted) setState({ loading: false, items: [], error })
      })
    return () => controller.abort()
  }, [classId, revision])

  async function change(action, learnerId) {
    if (pending.current) return false
    pending.current = true
    setFeedback({ ...idle, busy: true })
    const removing = action === 'remove'
    try {
      const operation = removing ? removeClassMember : unblockClassMember
      const { member, member_count: count } = await operation(classId, learnerId)
      setState((current) => ({ ...current, items: current.items.map((item) =>
        item.learner_id === member.learner_id ? member : item) }))
      onMemberCountChange(classId, count)
      setFeedback({ ...idle, message: removing ? 'Đã xóa học viên khỏi lớp.' : 'Đã bỏ chặn học viên.' })
      return true
    } catch (error) {
      setFeedback({ ...idle, error })
      return false
    } finally {
      pending.current = false
    }
  }

  return {
    ...state, feedback, change,
    retry: () => {
      setState(loading)
      setFeedback(idle)
      setRevision((value) => value + 1)
    },
  }
}
