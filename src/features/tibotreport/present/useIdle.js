import { useEffect, useState } from "react"

/** Fare ve klavye bu kadar süredir durgun mu; ilk kıpırtıda `false`. */
export function useIdle(ms) {
  const [idle, setIdle] = useState(false)
  useEffect(() => {
    let timer
    const wake = () => {
      setIdle(false)
      clearTimeout(timer)
      timer = setTimeout(() => setIdle(true), ms)
    }
    wake()
    const events = ["pointermove", "pointerdown", "focusin"]
    for (const e of events) window.addEventListener(e, wake)
    return () => {
      clearTimeout(timer)
      for (const e of events) window.removeEventListener(e, wake)
    }
  }, [ms])
  return idle
}
