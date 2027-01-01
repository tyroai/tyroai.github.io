import { useCallback, useMemo, useRef, useState } from "react"
import { CardRefreshContext, useCardRefresh } from "./cardRefresh"

export function CardRefreshScope({ children }) {
  const fn = useRef(null)
  const lastAt = useRef(0)
  const [entry, setEntry] = useState(null)

  const register = useCallback((run, cooldownMs) => {
    const own = { run }
    fn.current = own
    setEntry({ cooldownMs })
    return () => {
      if (fn.current !== own) return
      fn.current = null
      setEntry(null)
    }
  }, [])

  const run = useCallback(() => {
    const cooldown = entry?.cooldownMs ?? 0
    if (!fn.current || Date.now() - lastAt.current < cooldown) return
    lastAt.current = Date.now()
    try {
      const out = fn.current.run()
      if (out && typeof out.catch === "function") out.catch(() => {})
    } catch {
    }
  }, [entry])

  const cooling = useCallback(() => Date.now() - lastAt.current < (entry?.cooldownMs ?? 0), [entry])

  const value = useMemo(
    () => ({ register, run, cooling, ready: Boolean(entry) }),
    [register, run, cooling, entry],
  )
  return <CardRefreshContext.Provider value={value}>{children}</CardRefreshContext.Provider>
}

export function RefreshOn({ run, cooldownMs = 0 }) {
  useCardRefresh(run, { cooldownMs })
  return null
}
