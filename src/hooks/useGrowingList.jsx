import { useCallback, useEffect, useState } from "react"

const REACH = { height: 600, marginTop: -600, pointerEvents: "none" }

export const LIST_STEP = 60

export function useGrowingList({ total, resetKey, enabled = true, need = 0 }) {
  const [state, setState] = useState({ key: resetKey, limit: LIST_STEP })
  const current = state.key === resetKey ? state : { key: resetKey, limit: LIST_STEP }
  if (current !== state) setState(current)
  const limit = Math.min(total, Math.max(current.limit, need))
  const more = limit < total

  const [node, setNode] = useState(null)
  const grow = useCallback(
    () => setState((s) => (s.key === resetKey ? { ...s, limit: s.limit + LIST_STEP } : s)),
    [resetKey],
  )
  useEffect(() => {
    const el = node
    if (!enabled || !more || !el || typeof IntersectionObserver === "undefined") return undefined
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) grow()
    })
    io.observe(el)
    return () => io.disconnect()
  }, [enabled, more, limit, grow, node])

  const sentinel = more ? <div ref={setNode} aria-hidden="true" style={REACH} /> : null
  return { limit, sentinel }
}
