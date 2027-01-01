import { useEffect, useRef, useState } from "react"

const HOLD_MS = 220
const SLOP = 10
const SWIPE = 48
const DISMISS = 96

export function useStoryGestures({ cardRef, onPrev, onNext, onClose }) {
  const [held, setHeld] = useState(false)
  const g = useRef(null)
  const swallow = useRef(false)

  useEffect(() => () => clearTimeout(g.current?.timer), [])

  const swallowNextClick = () => {
    swallow.current = true
    setTimeout(() => {
      swallow.current = false
    }, 0)
  }
  const settle = () => {
    const el = cardRef.current
    if (!el) return
    el.style.transform = ""
    el.style.opacity = ""
  }
  const onPointerDown = (e) => {
    if (e.button !== 0) return
    clearTimeout(g.current?.timer)
    const timer = setTimeout(() => {
      if (!g.current) return
      g.current.held = true
      setHeld(true)
    }, HOLD_MS)
    g.current = { x: e.clientX, y: e.clientY, timer, held: false, moved: false }
    e.currentTarget.setPointerCapture?.(e.pointerId)
  }
  const onPointerMove = (e) => {
    const s = g.current
    if (!s) return
    const dx = e.clientX - s.x
    const dy = e.clientY - s.y
    if (!s.moved && Math.hypot(dx, dy) > SLOP) {
      s.moved = true
      clearTimeout(s.timer)
    }
    const el = cardRef.current
    if (onClose && s.moved && dy > 0 && dy > Math.abs(dx) && el) {
      el.style.transform = `translateY(${dy}px)`
      el.style.opacity = String(Math.max(0.4, 1 - dy / 600))
    }
  }
  const onPointerUp = (e) => {
    const s = g.current
    g.current = null
    if (!s) return
    clearTimeout(s.timer)
    if (s.held) {
      setHeld(false)
      swallowNextClick()
      return
    }
    if (!s.moved) return
    swallowNextClick()
    const dx = e.clientX - s.x
    const dy = e.clientY - s.y
    settle()
    if (onClose && dy > DISMISS && dy > Math.abs(dx)) onClose()
    else if (Math.abs(dx) > SWIPE && Math.abs(dx) > Math.abs(dy)) (dx < 0 ? onNext : onPrev)()
  }
  const onPointerCancel = () => {
    clearTimeout(g.current?.timer)
    g.current = null
    setHeld(false)
    settle()
  }
  const tap = (action) => () => {
    if (!swallow.current) action()
  }

  return {
    held,
    tap,
    bind: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel },
  }
}
