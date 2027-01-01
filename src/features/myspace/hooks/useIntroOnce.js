import { useEffect, useState } from "react"

const seen = new Set()

const reducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches

const unwatched = () => typeof document !== "undefined" && document.hasFocus?.() === false

export function useIntroOnce(key) {
  const [play] = useState(() => !seen.has(key) && !reducedMotion() && !unwatched())
  useEffect(() => {
    if (play) seen.add(key)
  }, [key, play])
  return play
}
