import { useEffect, useState } from 'react'
import { readStudyPage } from '../api/studyApi.js'

export const kindName = { KANA: 'Kana', KANJI: 'Kanji', WORD: 'Từ vựng', GRAMMAR: 'Ngữ pháp' }
export const scopeName = { HIRAGANA: 'Hiragana', KATAKANA: 'Katakana' }

export function useStudyProgress(screen) {
  const [result, setResult] = useState(null)
  const [failure, setFailure] = useState(null)
  const [reload, setReload] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    readStudyPage(screen, controller.signal).then(setResult).catch((error) => {
      if (!controller.signal.aborted) setFailure(error)
    })
    return () => controller.abort()
  }, [screen, reload])

  function retry() {
    setFailure(null)
    setReload((value) => value + 1)
  }

  return { result, failure, retry }
}
