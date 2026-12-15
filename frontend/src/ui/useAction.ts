import { useState } from 'react'

// Runs a call to the server and keeps what a form shows about it: busy, error, success.
export function useAction() {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState('')

  async function run(action: () => Promise<unknown>, success = '') {
    setPending(true)
    setError('')
    setDone('')
    try {
      await action()
      setDone(success)
      return true
    } catch (e) {
      setError((e as Error).message)
      return false
    } finally {
      setPending(false)
    }
  }

  return { pending, error, done, setError, run }
}
