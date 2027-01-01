// Işığı açar; kapanınca odak açan düğmeye döner.
import { useEffect, useRef } from "react"
import { useLight } from "@tyro/ui"

export function useShine() {
  const { light, on } = useLight(), from = useRef(null)
  useEffect(() => {
    if (on || !from.current) return
    if (document.activeElement === document.body) from.current.focus({ preventScroll: true })
    from.current = null
  }, [on])
  return [(steps) => { light(steps); from.current = document.activeElement }, on]
}
