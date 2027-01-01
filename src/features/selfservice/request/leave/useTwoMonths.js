import { useEffect, useState } from "react"

const TWO_MONTHS_REM = 33

export function useTwoMonths(ref) {
  const [two, setTwo] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || typeof ResizeObserver === "undefined") return undefined
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16
    const ro = new ResizeObserver(([e]) => setTwo(e.contentRect.width >= TWO_MONTHS_REM * rem))
    ro.observe(el)
    return () => ro.disconnect()
  }, [ref])
  return two
}

export const weeksOf = (cells) =>
  Array.from({ length: Math.ceil(cells.length / 7) }, (_, w) => cells.slice(w * 7, w * 7 + 7))
