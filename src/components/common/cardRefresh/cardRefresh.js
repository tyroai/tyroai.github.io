import { createContext, useContext, useEffect, useRef } from "react"

export const CardRefreshContext = createContext(null)

export const PAID_COOLDOWN_MS = 15_000

export function useCardRefresh(fn, { cooldownMs = 0 } = {}) {
  const scope = useContext(CardRefreshContext)
  const ref = useRef(fn)
  useEffect(() => {
    ref.current = fn
  })
  const register = scope?.register
  const has = typeof fn === "function"
  useEffect(() => {
    if (!register || !has) return undefined
    return register(() => ref.current?.(), cooldownMs)
  }, [register, cooldownMs, has])
}

export function useCardRefreshMenu() {
  return useContext(CardRefreshContext)
}
