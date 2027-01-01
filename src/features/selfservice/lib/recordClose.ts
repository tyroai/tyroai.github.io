import { useEffect, useRef } from "react"

const EVENT = "tyro:record-close"

export const closeOpenRecord = () => window.dispatchEvent(new Event(EVENT))

export function useRecordCloseRequest(close: () => void) {
  const ref = useRef(close)
  useEffect(() => {
    ref.current = close
  })
  useEffect(() => {
    const on = () => ref.current()
    window.addEventListener(EVENT, on)
    return () => window.removeEventListener(EVENT, on)
  }, [])
}
