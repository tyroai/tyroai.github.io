import { useEffect, useRef } from "react"
import { useSearchParams } from "react-router-dom"

export function useUrlCommand(param, expected, run, ready = true) {
  const [params, setParams] = useSearchParams()
  const value = params.get(param)
  const done = useRef(false)
  useEffect(() => {
    const match =
      typeof expected === "function" ? value != null && expected(value) : value === expected
    if (!match) {
      done.current = false
      return
    }
    if (!ready || done.current) return
    done.current = true
    run(value)
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        next.delete(param)
        return next
      },
      { replace: true },
    )
  }, [value, expected, ready, run, param, setParams])
}
