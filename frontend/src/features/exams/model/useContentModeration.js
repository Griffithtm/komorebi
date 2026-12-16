import { useEffect, useRef, useState } from 'react'
import {
  changeModeration, changeQuestionModeration, getModerationDetail, getQuestionModerationDetail, listModeration,
} from '../api/moderationApi.js'

export function useContentModeration() {
  const [state, setState] = useState('PENDING')
  const [source, setSource] = useState('')
  const [page, setPage] = useState(1)
  const [entry, select] = useState(null)
  const [itemTarget, setItemTarget] = useState(null)
  const [revision, setRevision] = useState(0)
  const [queueOutcome, setQueue] = useState(null)
  const [detailOutcome, setDetail] = useState(null)
  const [itemOutcome, setItemOutcome] = useState(null)
  const [message, setMessage] = useState(null)
  const [itemMessage, setItemMessage] = useState(null)
  const [busy, setBusy] = useState(false)
  const [itemBusy, setItemBusy] = useState(false)
  const submitting = useRef(false)
  const itemSubmitting = useRef(false)
  const queueKey = [state, source, page, revision].join(':')
  const detailKey = entry && [entry.kind, entry.id, revision].join(':')
  const itemKey = itemTarget && [itemTarget.kind, itemTarget.id, revision].join(':')

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    listModeration({ state, source, page, signal }).then(
      (value) => { if (!signal.aborted) setQueue({ key: queueKey, value }) },
      (error) => { if (!signal.aborted) setQueue({ key: queueKey, error }) },
    )
    return () => controller.abort()
  }, [state, source, page, queueKey])

  useEffect(() => {
    if (!entry) return undefined
    const controller = new AbortController()
    const { signal } = controller
    getModerationDetail({ entry, signal }).then(
      (value) => { if (!signal.aborted) setDetail({ key: detailKey, value }) },
      (error) => { if (!signal.aborted) setDetail({ key: detailKey, error }) },
    )
    return () => controller.abort()
  }, [entry, detailKey])

  useEffect(() => {
    if (!itemTarget) return undefined
    const controller = new AbortController()
    const { signal } = controller
    getQuestionModerationDetail({ target: itemTarget, signal }).then(
      (value) => { if (!signal.aborted) setItemOutcome({ key: itemKey, value }) },
      (error) => { if (!signal.aborted) setItemOutcome({ key: itemKey, error }) },
    )
    return () => controller.abort()
  }, [itemTarget, itemKey])

  function changeFilter(setter, value) {
    setter(value)
    select(null)
    setPage(1)
    setMessage(null)
  }

  function changePage(next) {
    setPage(next)
    select(null)
    setMessage(null)
  }

  const refresh = () => setRevision((count) => count + 1)

  async function change(action, reason) {
    if (!entry || submitting.current) return false
    submitting.current = true
    setBusy(true)
    setMessage(null)
    try {
      await changeModeration({ entry, action, reason })
      setMessage({ success: true, text: { review: 'Đã đánh dấu hậu kiểm.', hide: 'Đã gỡ nội dung.', restore: 'Đã khôi phục nội dung.' }[action] })
      refresh()
      return true
    } catch (error) {
      setMessage({ success: false, text: error.message })
      if ([401, 403, 404, 409].includes(error.status)) refresh()
      return false
    } finally {
      submitting.current = false
      setBusy(false)
    }
  }

  async function changeItem(action, reason) {
    if (!itemTarget || itemSubmitting.current) return false
    itemSubmitting.current = true
    setItemBusy(true)
    setItemMessage(null)
    try {
      await changeQuestionModeration({ target: itemTarget, action, reason })
      setItemMessage({ success: true, text: action === 'hide' ? 'Đã gỡ nội dung.' : 'Đã khôi phục nội dung.' })
      refresh()
      return true
    } catch (error) {
      setItemMessage({ success: false, text: error.message })
      if ([401, 403, 404, 409].includes(error.status)) refresh()
      return false
    } finally {
      itemSubmitting.current = false
      setItemBusy(false)
    }
  }

  const queue = queueOutcome?.key === queueKey ? queueOutcome : null
  const detail = detailOutcome?.key === detailKey ? detailOutcome : null
  const itemDetail = itemOutcome?.key === itemKey ? itemOutcome : null
  return {
    state, source, page, entry, queue, detail, busy, message, refresh, change, changePage,
    itemTarget, itemDetail, itemBusy, itemMessage, changeItem,
    openItem: (target) => { setItemTarget(target); setItemMessage(null) },
    closeItem: () => { setItemTarget(null); setItemMessage(null) },
    changeState: (event) => changeFilter(setState, event.target.value),
    changeSource: (event) => changeFilter(setSource, event.target.value),
    select: (selected) => { select(selected); setMessage(null) },
  }
}
