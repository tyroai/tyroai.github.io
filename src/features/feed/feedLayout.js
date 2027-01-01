import { createContext, useContext, useLayoutEffect, useMemo, useState } from "react"
import { useMediaQuery } from "@/hooks/useMediaQuery"

const SOCIAL_MIN_REM = 40
const SHORT_TOUCH = "(max-height: 500px) and (pointer: coarse)"

export const FeedLayoutContext = createContext({ social: false })

export const useFeedLayout = () => useContext(FeedLayoutContext)

const remPx = () => parseFloat(getComputedStyle(document.documentElement).fontSize) || 16

export function useSocialLayout(ref) {
  const shortTouch = useMediaQuery(SHORT_TOUCH)
  const [wide, setWide] = useState(false)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return undefined
    const read = (width) => setWide(width >= SOCIAL_MIN_REM * remPx())
    const cs = getComputedStyle(el)
    read(el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight))
    if (typeof ResizeObserver === "undefined") return undefined
    const observer = new ResizeObserver(([entry]) => read(entry.contentRect.width))
    observer.observe(el)
    return () => observer.disconnect()
  }, [ref])
  const social = wide && !shortTouch
  return useMemo(() => ({ social }), [social])
}
