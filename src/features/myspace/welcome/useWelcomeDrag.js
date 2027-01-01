import { useCallback, useEffect, useRef } from "react"
import { animate, useMotionValue, useTransform } from "motion/react"
import { releaseVelocity, rubber, shouldDismiss } from "@/lib/gesture"

const SNAP = { type: "spring", stiffness: 438, damping: 34, restDelta: 0.4, restSpeed: 8 }
export const FLING = { type: "spring", stiffness: 300, damping: 35, restDelta: 1, restSpeed: 30 }
export const CALM = { type: "spring", bounce: 0, duration: 0.55 }
export const QUICK = { type: "spring", bounce: 0, duration: 0.34 }
const FADE = { duration: 0.2, ease: "easeOut" }
const SLOP = 6
const RUBBER_MAX = 40
const OFF = 32

const reduced = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
const tick = () => {
  try {
    navigator.vibrate?.(8)
  } catch {
  }
}

export function useWelcomeDrag(panelRef, onClosed) {
  const y = useMotionValue(-2000)
  const fade = useMotionValue(1)
  const size = useRef(1)
  const st = useRef({ id: null, startY: 0, base: 0, on: false, dragged: false, samples: [] })
  const anim = useRef(null)
  const closing = useRef(false)
  const done = useRef(onClosed)
  useEffect(() => {
    done.current = onClosed
  })
  useEffect(() => () => anim.current?.stop(), [])

  const measure = useCallback(() => {
    size.current = panelRef.current?.offsetHeight || 1
    return size.current
  }, [panelRef])

  const progress = useTransform(
    () => Math.min(1, Math.max(0, 1 + y.get() / size.current)) * fade.get(),
  )

  const run = useCallback((value, to, spec, velocity = 0, after) => {
    anim.current?.stop()
    anim.current = animate(value, to, { ...spec, velocity, onComplete: after })
  }, [])

  const finish = useCallback(() => done.current?.(), [])

  const close = useCallback(
    (velocity = 0, spec = CALM) => {
      if (closing.current) return
      closing.current = true
      if (reduced()) run(fade, 0, FADE, 0, finish)
      else run(y, -(measure() + OFF), spec, velocity, finish)
    },
    [fade, finish, measure, run, y],
  )

  const open = useCallback(() => {
    const h = measure()
    if (reduced()) {
      y.set(0)
      fade.set(0)
      run(fade, 1, FADE)
      return
    }
    y.set(-(h + OFF))
    run(y, 0, CALM)
  }, [fade, measure, run, y])

  const settle = useCallback(
    (v) => {
      const h = measure()
      if (shouldDismiss({ pos: -y.get(), v: -v, size: h })) {
        tick()
        close(v, FLING)
      } else if (reduced()) y.set(0)
      else run(y, 0, SNAP, v)
    },
    [close, measure, run, y],
  )

  const bind = {
    style: { touchAction: "none" },
    onPointerDown(e) {
      if ((e.pointerType === "mouse" && e.button !== 0) || closing.current) return
      const s = st.current
      s.id = e.pointerId
      s.startY = e.clientY
      s.samples = []
      s.dragged = false
      s.base = y.get()
      s.on = y.isAnimating()
      if (s.on) {
        anim.current?.stop()
        s.base = y.get()
        e.currentTarget.setPointerCapture?.(e.pointerId)
      }
    },
    onPointerMove(e) {
      const s = st.current
      if (e.pointerId !== s.id) return
      const dy = e.clientY - s.startY
      if (!s.on) {
        if (Math.abs(dy) < SLOP) return
        s.on = true
        s.base = y.get() - dy
        e.currentTarget.setPointerCapture?.(e.pointerId)
      }
      s.dragged = true
      const raw = s.base + dy
      y.set(raw <= 0 ? raw : rubber(raw, RUBBER_MAX))
      s.samples.push({ pos: raw, t: e.timeStamp })
      if (s.samples.length > 8) s.samples.shift()
    },
    onPointerUp(e) {
      const s = st.current
      if (e.pointerId !== s.id) return
      s.id = null
      if (!s.on) return
      s.on = false
      settle(releaseVelocity(s.samples, e.timeStamp))
    },
    onPointerCancel(e) {
      const s = st.current
      if (e.pointerId !== s.id) return
      s.id = null
      if (s.on) settle(0)
      s.on = false
    },
    onClickCapture(e) {
      if (!st.current.dragged) return
      st.current.dragged = false
      e.preventDefault()
      e.stopPropagation()
    },
  }

  return { y, fade, progress, bind, open, close }
}
