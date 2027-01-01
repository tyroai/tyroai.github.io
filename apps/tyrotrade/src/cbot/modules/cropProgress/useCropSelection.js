import { useCallback } from "react"
import { useSearchParams } from "react-router-dom"

const KEYS = { stage: "cs", cond: "cc", measure: "cm" }

export function useCropSelection() {
  const [params, setParams] = useSearchParams()
  const set = useCallback(
    (name, value) =>
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          next.set(KEYS[name], value)
          return next
        },
        { replace: true },
      ),
    [setParams],
  )
  return {
    stage: params.get(KEYS.stage),
    cond: params.get(KEYS.cond),
    measure: params.get(KEYS.measure),
    setStage: useCallback((v) => set("stage", v), [set]),
    setCond: useCallback((v) => set("cond", v), [set]),
    setMeasure: useCallback((v) => set("measure", v), [set]),
  }
}

export const resolveKey = (items, wanted, fallback) => (items.some((s) => s.key === wanted) ? wanted : fallback)
