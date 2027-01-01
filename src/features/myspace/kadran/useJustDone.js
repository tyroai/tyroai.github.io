import { useCallback, useEffect, useRef, useState } from "react"

const HOLD_MS = 1300
const FLY_MS = 340

export function useJustDone() {
  const [state, setState] = useState(null)
  const timers = useRef([])
  const clear = () => {
    timers.current.forEach(clearTimeout)
    timers.current = []
  }
  useEffect(() => clear, [])
  const fly = useCallback((id) => {
    clear()
    setState({ id, out: false })
    timers.current = [
      setTimeout(() => setState({ id, out: true }), HOLD_MS),
      setTimeout(() => setState(null), HOLD_MS + FLY_MS),
    ]
  }, [])
  return [state, fly]
}
