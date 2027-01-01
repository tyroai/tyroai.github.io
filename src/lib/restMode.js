import { useSyncExternalStore } from "react"

export const IDLE_MS = 60_000
const CHECK_MS = 5_000
const INPUT = ["pointermove", "pointerdown", "keydown", "wheel", "touchstart"]

let rest = false
let lastInput = 0
const CALM_MS = 15_000
const TIMER_MS = 3_000
let calm = null
const held = new Map()
const subs = new Set()

function holdOne(a) {
  if (held.has(a) || a.effect?.getTiming?.().iterations !== Infinity) return false
  held.set(a, a.playbackRate)
  a.playbackRate = 0
  return true
}

function hold(doc) {
  for (const a of held.keys()) if (a.playState === "idle") held.delete(a)
  for (const a of doc.getAnimations?.() ?? []) holdOne(a)
}

function settle(e) {
  if (!calm) return
  calm.queue.push(e)
  if (calm.pending) return
  calm.pending = true
  calm.frame = calm.win.requestAnimationFrame?.(flushCalm)
}

function flushCalm() {
  if (!calm) return
  const started = new Map()
  for (const e of calm.queue.splice(0)) {
    if (!started.has(e.target)) started.set(e.target, new Set())
    started.get(e.target).add(e.pseudoElement || "")
  }
  calm.pending = false
  const loops = []
  const intros = []
  for (const a of calm.doc.getAnimations?.() ?? []) {
    if (held.has(a)) continue
    if (a.effect?.getTiming?.().iterations === Infinity) loops.push(a)
    else if (
      "animationName" in a &&
      started.get(a.effect?.target)?.has(a.effect?.pseudoElement || "") &&
      a.playState === "running" &&
      a.playbackRate !== 0 &&
      (a.effect.getComputedTiming?.().activeDuration ?? 0) <= TIMER_MS
    )
      intros.push(a)
  }
  for (const a of loops) holdOne(a)
  for (const a of intros) {
    try {
      a.finish()
    } catch {
    }
  }
}

function endCalm() {
  if (!calm) return
  calm.doc.removeEventListener?.("animationstart", settle, true)
  calm.win.clearTimeout?.(calm.timer)
  if (calm.pending) calm.win.cancelAnimationFrame?.(calm.frame)
  calm = null
}

function release() {
  for (const [a, rate] of held) if (a.playbackRate === 0) a.playbackRate = rate || 1
  held.clear()
}

function setRest(next, doc) {
  if (next === rest) return
  rest = next
  if (next) hold(doc)
  else {
    endCalm()
    release()
  }
  for (const fn of subs) fn()
}

export function startRestMode(win = typeof window === "undefined" ? null : window) {
  if (!win) return () => {}
  const doc = win.document
  const now = () => win.performance.now()
  lastInput = now()
  const active = () => {
    lastInput = now()
    if (rest && doc.hasFocus()) setRest(false, doc)
  }
  const check = () => {
    const away = !doc.hasFocus() || now() - lastInput >= IDLE_MS
    if (away && rest) hold(doc)
    else setRest(away, doc)
  }
  for (const e of INPUT) win.addEventListener(e, active, { passive: true, capture: true })
  win.addEventListener("focus", active)
  win.addEventListener("blur", check)
  const timer = win.setInterval(check, CHECK_MS)
  if (!doc.hasFocus()) {
    calm = {
      doc,
      win,
      timer: win.setTimeout?.(endCalm, CALM_MS),
      queue: [],
      pending: false,
      frame: 0,
    }
    doc.addEventListener?.("animationstart", settle, true)
    setRest(true, doc)
  }
  return () => {
    for (const e of INPUT) win.removeEventListener(e, active, { capture: true })
    win.removeEventListener("focus", active)
    win.removeEventListener("blur", check)
    win.clearInterval(timer)
    endCalm()
    setRest(false, doc)
  }
}

export const useRest = () =>
  useSyncExternalStore(
    (fn) => {
      subs.add(fn)
      return () => subs.delete(fn)
    },
    () => rest,
    () => false,
  )
