import { useEffect, useState } from "react"
import { useReducedMotion } from "motion/react"
import { useOrbIdleState } from "@/hooks/useOrbIdleState"

const GREET_MS = 2400

export function useLoginMood(connecting) {
  const reduce = useReducedMotion()
  const [hello, setHello] = useState(() => !reduce)
  useEffect(() => {
    if (!hello) return undefined
    const id = window.setTimeout(() => setHello(false), GREET_MS)
    return () => window.clearTimeout(id)
  }, [hello])
  const idle = useOrbIdleState({ enabled: !hello && !connecting })

  if (connecting) return "logging-in"
  if (idle === "sleeping") return "sleeping"
  if (idle === "greeting") return "success"
  return hello ? "greeting" : "idle"
}
