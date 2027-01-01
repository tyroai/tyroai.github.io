import { useCallback } from "react"
import { useSearchParams } from "react-router-dom"
import { BASES, DEFAULT_BASIS } from "./logic"

export function useCotBasis() {
  const [params, setParams] = useSearchParams()
  const raw = params.get("basis")
  const basis = BASES.includes(raw) ? raw : DEFAULT_BASIS
  const setBasis = useCallback(
    (next) =>
      setParams(
        (prev) => {
          const p = new URLSearchParams(prev)
          if (next === DEFAULT_BASIS) p.delete("basis")
          else p.set("basis", next)
          return p
        },
        { replace: true },
      ),
    [setParams],
  )
  return [basis, setBasis]
}
