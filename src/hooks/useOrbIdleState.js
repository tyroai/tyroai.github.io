import { useEffect, useRef, useState } from "react"


const ACTIVITY = ["pointermove", "pointerdown", "keydown", "wheel", "scroll", "touchstart"]

const SLEEP_AFTER_MS = 5000

const GREET_MS = 2400

export function useOrbIdleState({ enabled, speed = 1 }) {
  const [phase, setPhase] = useState("awake")
  const lastRef = useRef(0)

  useEffect(() => {
    if (!enabled) return

    lastRef.current = performance.now()

    const onActivity = () => {
      lastRef.current = performance.now()
      setPhase((p) => (p === "asleep" ? "greeting" : p))
    }
    const onVisible = () => {
      if (!document.hidden) onActivity()
    }

    for (const type of ACTIVITY) {
      window.addEventListener(type, onActivity, { passive: true })
    }
    document.addEventListener("visibilitychange", onVisible)

    const tick = window.setInterval(() => {
      if (document.hidden) return
      setPhase((p) =>
        p === "awake" && performance.now() - lastRef.current >= SLEEP_AFTER_MS ? "asleep" : p,
      )
    }, 1000)

    return () => {
      for (const type of ACTIVITY) window.removeEventListener(type, onActivity)
      document.removeEventListener("visibilitychange", onVisible)
      window.clearInterval(tick)
    }
  }, [enabled])

  useEffect(() => {
    if (phase !== "greeting") return
    const ms = GREET_MS / Math.max(0.4, Math.min(2, speed || 1))
    const id = window.setTimeout(() => setPhase("awake"), ms)
    return () => window.clearTimeout(id)
  }, [phase, speed])

  if (!enabled) return null
  return phase === "asleep" ? "sleeping" : phase === "greeting" ? "greeting" : null
}
