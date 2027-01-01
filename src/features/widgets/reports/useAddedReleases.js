import { useCallback, useState } from "react"

const KEY = "tyro-report-day-v1"
const KEEP = 40

function read() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "null")
    return v?.v === 1 && Array.isArray(v.added) ? v.added : []
  } catch {
    return []
  }
}

export function useAddedReleases() {
  const [added, setAdded] = useState(read)
  const mark = useCallback((key) => {
    setAdded((list) => {
      const next = [...list.filter((x) => x !== key), key].slice(-KEEP)
      try {
        localStorage.setItem(KEY, JSON.stringify({ v: 1, added: next }))
      } catch {
      }
      return next
    })
  }, [])
  return { has: (key) => added.includes(key), mark }
}
