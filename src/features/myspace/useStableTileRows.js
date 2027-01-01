import { useEffect, useState } from "react"

export function useStableTileRows(groupRef, compact) {
  const [row, setRow] = useState(0)
  useEffect(() => {
    const g = groupRef.current
    if (!compact || !g || typeof ResizeObserver === "undefined") return undefined
    const ro = new ResizeObserver(() => setRow(g.firstElementChild?.offsetHeight ?? 0))
    ro.observe(g)
    return () => ro.disconnect()
  }, [groupRef, compact])
  return !compact && row ? { "--tile-row": `${row}px` } : undefined
}
