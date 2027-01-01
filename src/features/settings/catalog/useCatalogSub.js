import { useCallback } from "react"
import { useSearchParams } from "react-router-dom"
import { parseSub } from "./catalogLogic"

export function useCatalogSub() {
  const [params, setParams] = useSearchParams()
  const sub = parseSub(params.get("sub"))
  const setSub = useCallback(
    (next) =>
      setParams(
        (prev) => {
          const p = new URLSearchParams(prev)
          p.set("sub", next)
          return p
        },
        { replace: true },
      ),
    [setParams],
  )
  return [sub, setSub]
}
