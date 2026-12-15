import { useEffect, useRef, useState } from 'react'
import { readStudyPage } from '../api/studyApi.js'
import { mergeReviewItems } from './review.js'

export const kindName = { KANA: 'Kana', KANJI: 'Kanji', WORD: 'Từ vựng', GRAMMAR: 'Ngữ pháp' }
export const scopeName = { HIRAGANA: 'Hiragana', KATAKANA: 'Katakana' }

export function useStudyProgress(screen) {
  const [result, setResult] = useState(null)
  const [failure, setFailure] = useState(null)
  const [reload, setReload] = useState(0)
  const [loadingMore, setLoadingMore] = useState(false)
  const [pageFailure, setPageFailure] = useState(null)
  const nextRequest = useRef(null)
  useEffect(() => {
    nextRequest.current?.abort()
    nextRequest.current = null
    setResult(null)
    setFailure(null)
    setPageFailure(null)
    setLoadingMore(false)
    const controller = new AbortController()
    readStudyPage(screen, controller.signal).then((data) => {
      if (!controller.signal.aborted) {
        setResult(data)
        setFailure(null)
      }
    }).catch((error) => {
      if (!controller.signal.aborted) setFailure(error)
    })
    // Back/forward cache may restore a pre-practice due list without remounting.
    const refresh = (event) => { if (event.persisted) setReload((value) => value + 1) }
    globalThis.addEventListener?.('pageshow', refresh)
    return () => {
      controller.abort()
      nextRequest.current?.abort()
      globalThis.removeEventListener?.('pageshow', refresh)
    }
  }, [screen, reload])

  function retry() {
    nextRequest.current?.abort()
    setResult(null)
    setFailure(null)
    setReload((value) => value + 1)
  }

  async function loadMore() {
    if (screen !== 'review' || !result?.next_cursor || nextRequest.current) return
    const controller = new AbortController()
    nextRequest.current = controller
    setLoadingMore(true)
    setPageFailure(null)
    try {
      const page = await readStudyPage('review', controller.signal, result.next_cursor)
      if (controller.signal.aborted) return
      if (page.next_cursor === result.next_cursor) throw new Error('Máy chủ trả lại cùng mốc tải tiếp. Hãy tải lại hàng ôn.')
      setResult((previous) => previous ? { ...page, items: mergeReviewItems(previous.items, page.items) } : previous)
    } catch (error) {
      if (!controller.signal.aborted) {
        if ([401, 403].includes(error.status)) { setResult(null); setFailure(error) }
        else setPageFailure(error)
      }
    } finally {
      if (nextRequest.current === controller) {
        nextRequest.current = null
        if (!controller.signal.aborted) setLoadingMore(false)
      }
    }
  }

  return { result, failure, retry, loadMore, loadingMore, pageFailure }
}
