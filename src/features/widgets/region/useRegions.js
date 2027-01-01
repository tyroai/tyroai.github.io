import { useCallback, useEffect, useState } from "react"
import { DEFAULT_REGIONS, MAX_REGIONS, regionById } from "@/data/growingRegions"

const KEY = "tyro-region-weather-v1"

function read() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY))
    if (s?.v === 1 && Array.isArray(s.ids))
      return s.ids.filter((id, i, a) => regionById(id) && a.indexOf(id) === i).slice(0, MAX_REGIONS)
  } catch {
  }
  return DEFAULT_REGIONS
}

const listeners = new Set()

export function useRegions() {
  const [ids, setIds] = useState(read)
  useEffect(() => {
    listeners.add(setIds)
    return () => listeners.delete(setIds)
  }, [])
  const toggle = useCallback((id) => {
    const cur = read()
    const next = cur.includes(id)
      ? cur.filter((x) => x !== id)
      : cur.length < MAX_REGIONS
        ? [...cur, id]
        : cur
    if (next === cur || !next.length) return
    try {
      localStorage.setItem(KEY, JSON.stringify({ v: 1, ids: next }))
    } catch {
    }
    for (const fn of listeners) fn(next)
  }, [])
  return { ids, toggle }
}
