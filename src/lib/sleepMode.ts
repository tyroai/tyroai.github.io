
export const SLEEP_IDLE_MS = 15 * 60_000
const CHECK_MS = 30_000
const INPUT = ["pointerdown", "pointermove", "keydown", "wheel", "touchstart"] as const

let started = false
let asleep = false
let asleepSince = 0
let lastInput = 0
const wakers = new Set<(awayMs: number) => void>()

const hidden = () => typeof document !== "undefined" && document.visibilityState === "hidden"

function evaluate(now = Date.now()): void {
  const should = hidden() || now - lastInput >= SLEEP_IDLE_MS
  if (should === asleep) return
  asleep = should
  if (asleep) {
    asleepSince = now
    return
  }
  const away = now - asleepSince
  for (const fn of [...wakers]) {
    try {
      fn(away)
    } catch {
    }
  }
}

function start(): void {
  if (started || typeof window === "undefined") return
  started = true
  lastInput = Date.now()
  asleep = hidden()
  asleepSince = asleep ? lastInput : 0
  const onInput = () => {
    lastInput = Date.now()
    if (asleep) evaluate(lastInput)
  }
  for (const type of INPUT) window.addEventListener(type, onInput, { capture: true, passive: true })
  window.addEventListener("popstate", onInput)
  window.addEventListener("focus", onInput)
  document.addEventListener("visibilitychange", () => evaluate())
  window.setInterval(() => evaluate(), CHECK_MS)
}

export function isAsleep(): boolean {
  start()
  return asleep
}

export function onWake(fn: (awayMs: number) => void): () => void {
  start()
  wakers.add(fn)
  return () => {
    wakers.delete(fn)
  }
}

export function __sleepTesting(): {
  evaluate: (now?: number) => void
  input: (now?: number) => void
} {
  start()
  return {
    evaluate,
    input: (now = Date.now()) => {
      lastInput = now
      if (asleep) evaluate(now)
    },
  }
}
