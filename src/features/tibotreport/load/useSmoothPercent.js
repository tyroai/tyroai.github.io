import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { isSlow, percentOf } from "../lib/pace"

// Son biletler de yelpazeye varsın.
const HOLD_MS = 1000

/** Yumuşak ilerleyen yüzde. `done` olunca kalanı hızla tamamlar, kısa bekleyip `onEnd` der. */
export function useSmoothPercent(jobs, done, onEnd) {
  const input = useRef({ jobs, done, onEnd })
  const [pct, setPct] = useState(0)
  const [slow, setSlow] = useState(false)
  const running = jobs !== null
  useLayoutEffect(() => {
    input.current = { jobs, done, onEnd }
  })
  useEffect(() => {
    if (!running) return
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    let raf = 0
    let value = 0
    let last = performance.now()
    let full = 0
    let ended = false
    const end = () => {
      if (ended) return
      ended = true
      input.current.onEnd()
    }
    const step = (now) => {
      const dt = Math.min(0.1, (now - last) / 1000)
      last = now
      const { jobs: list, done: ready } = input.current
      if (ready) {
        value = calm ? 100 : Math.min(100, value + Math.max(70, (100 - value) * 9) * dt)
        if (value >= 100) {
          full ||= now
          if (now - full > (calm ? 0 : HOLD_MS)) return end()
        }
      } else {
        const goal = percentOf(list ?? [], now)
        value = Math.max(value, value + (goal - value) * (1 - Math.exp(-dt * 5)))
      }
      setPct(Math.floor(value))
      setSlow(!ready && isSlow(list ?? [], now))
      raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    // Arka plandaki sekmede çizim durur: iş bittiyse beklemeden rapora geçilir.
    const hidden = setInterval(() => document.hidden && input.current.done && end(), 1000)
    return () => {
      cancelAnimationFrame(raf)
      clearInterval(hidden)
      setPct(0)
    }
  }, [running])
  return { pct, slow }
}
