import { useCallback, useState } from "react"

const KEY = "tyro-plan-view-v1"
const VIEWS = new Set(["list", "grid"])

function read() {
  try {
    const v = window.localStorage.getItem(KEY)
    return VIEWS.has(v) ? v : "list"
  } catch {
    return "list"
  }
}

export function usePlanView() {
  const [view, setView] = useState(read)
  const change = useCallback((next) => {
    if (!VIEWS.has(next)) return
    setView(next)
    try {
      window.localStorage.setItem(KEY, next)
    } catch {
    }
  }, [])
  return [view, change]
}
