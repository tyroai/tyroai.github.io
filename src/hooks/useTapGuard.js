import { useCallback, useRef } from "react"

const SLOP = 8

const scrollerOf = (node) => {
  for (let el = node; el && el !== document.body; el = el.parentElement) {
    const oy = getComputedStyle(el).overflowY
    if ((oy === "auto" || oy === "scroll") && el.scrollHeight > el.clientHeight) return el
  }
  return document.scrollingElement
}

export function useTapGuard() {
  const press = useRef(null)
  const onPointerDown = useCallback((e) => {
    const box = scrollerOf(e.currentTarget)
    press.current = { x: e.clientX, y: e.clientY, box, top: box?.scrollTop ?? 0 }
  }, [])
  const isTap = useCallback((e) => {
    const p = press.current
    press.current = null
    if (e.detail === 0 || !p) return true
    const moved = Math.hypot(e.clientX - p.x, e.clientY - p.y) > SLOP
    const scrolled = Math.abs((p.box?.scrollTop ?? 0) - p.top) > 2
    return !moved && !scrolled
  }, [])
  return { onPointerDown, isTap }
}
