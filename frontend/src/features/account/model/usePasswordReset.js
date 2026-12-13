import { useRef, useState } from 'react'
import { confirmPasswordReset, requestPasswordReset } from '../api/accountApi.js'

export function usePasswordReset() {
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const [complete, setComplete] = useState(false)
  const inFlight = useRef(false)

  async function run(action) {
    if (inFlight.current) return
    inFlight.current = true
    setPending(true)
    setError('')
    setMessage('')
    try {
      await action()
    } catch (failure) {
      setError(failure.message)
    } finally {
      inFlight.current = false
      setPending(false)
    }
  }

  function send(event) {
    event.preventDefault()
    const address = new FormData(event.currentTarget).get('email')
    return run(async () => {
      const result = await requestPasswordReset(address)
      setEmail(address)
      setMessage(result.message)
    })
  }

  function confirm(event) {
    event.preventDefault()
    const fields = Object.fromEntries(new FormData(event.currentTarget))
    return run(async () => {
      await confirmPasswordReset({ ...fields, email })
      setComplete(true)
    })
  }

  return { email, message, error, pending, complete, send, confirm }
}
