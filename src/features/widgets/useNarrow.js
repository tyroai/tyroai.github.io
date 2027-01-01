import { useEffect, useState } from "react"

export function useNarrow(ref, limit) {
  const [narrow, setNarrow] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || typeof ResizeObserver === "undefined") return undefined
    const ro = new ResizeObserver(() => setNarrow(el.offsetWidth < limit))
    ro.observe(el)
    return () => ro.disconnect()
  }, [ref, limit])
  return narrow
}
