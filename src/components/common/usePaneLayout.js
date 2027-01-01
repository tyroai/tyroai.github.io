import { useLayoutEffect, useState } from "react"
import { useMediaQuery } from "@/hooks/useMediaQuery"

const SHORT_TOUCH = "(max-height: 500px) and (pointer: coarse)"

export function usePaneLayout(ref, min = 896) {
  const shortTouch = useMediaQuery(SHORT_TOUCH)
  const [wide, setWide] = useState(() => typeof window !== "undefined" && window.innerWidth >= min)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return undefined
    const read = (width) => setWide(width >= min)
    read(el.clientWidth)
    if (typeof ResizeObserver === "undefined") return undefined
    const observer = new ResizeObserver(([entry]) => read(entry.contentRect.width))
    observer.observe(el)
    return () => observer.disconnect()
  }, [ref, min])
  return wide && !shortTouch
}
