import { useEffect, useState } from 'react'
import { readAccountDemo, watchAccountDemo } from './accountDemo.js'

export function useAccountDemo() {
  const [data, setData] = useState(readAccountDemo)

  useEffect(() => watchAccountDemo(() => setData(readAccountDemo())), [])

  return data
}
