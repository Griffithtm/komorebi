import { useEffect, useState } from 'react'

export function useCopyClassCode(code) {
  const [result, setResult] = useState('')

  useEffect(() => {
    if (!result) return
    const timer = setTimeout(() => setResult(''), 3000)
    return () => clearTimeout(timer)
  }, [result])

  async function copy() {
    try {
      await navigator.clipboard.writeText(code)
      setResult('copied')
    } catch {
      setResult('manual')
    }
  }

  return { copy, result }
}
