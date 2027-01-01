import { useLayoutEffect, useState } from "react"
import { useIsMobile } from "@/hooks/use-mobile"
import { useMediaQuery } from "@/hooks/useMediaQuery"

export function rovingIndex(key, at, count, rtl = false) {
  if (count < 1) return -1
  const last = count - 1
  const next = rtl ? "ArrowLeft" : "ArrowRight"
  const prev = rtl ? "ArrowRight" : "ArrowLeft"
  if (key === next || key === "ArrowDown") return at >= last ? 0 : at + 1
  if (key === prev || key === "ArrowUp") return at <= 0 ? last : at - 1
  if (key === "Home") return 0
  if (key === "End") return last
  return -1
}

export const isRtl = (el) => Boolean(el) && getComputedStyle(el).direction === "rtl"

export function reveal(box, el, smooth) {
  if (!box || !el) return
  const margin = parseFloat(getComputedStyle(el).scrollMarginTop) || 0
  const top = el.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop
  box.scrollTo({ top: Math.max(0, top - margin), behavior: smooth ? "smooth" : "auto" })
}

const SHORT_TOUCH = "(max-height: 500px) and (pointer: coarse)"
const COARSE = "(pointer: coarse)"
const PHONE_MAX = 640

export function usePaneLayout(ref, min) {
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

export function usePhoneLayout(ref) {
  const mobile = useIsMobile()
  const coarse = useMediaQuery(COARSE)
  const shortTouch = useMediaQuery(SHORT_TOUCH)
  const [narrow, setNarrow] = useState(
    () => typeof window !== "undefined" && window.innerWidth < PHONE_MAX,
  )
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return undefined
    const read = (width) => setNarrow(width < PHONE_MAX)
    read(el.getBoundingClientRect().width)
    if (typeof ResizeObserver === "undefined") return undefined
    const observer = new ResizeObserver(([entry]) => read(entry.contentRect.width))
    observer.observe(el)
    return () => observer.disconnect()
  }, [ref])
  return shortTouch || ((mobile || coarse) && narrow)
}
