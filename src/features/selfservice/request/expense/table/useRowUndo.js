import { useCallback, useEffect, useState } from "react"

export function useRowUndo(ms = 8000) {
  const [last, setLast] = useState(null)
  const [hold, setHold] = useState(false)
  useEffect(() => {
    if (!last || hold) return
    const id = setTimeout(() => setLast(null), ms)
    return () => clearTimeout(id)
  }, [last, hold, ms])
  const push = useCallback((entry) => setLast(entry), [])
  const clear = useCallback(() => {
    setLast(null)
    setHold(false)
  }, [])
  return { last, push, clear, setHold }
}
