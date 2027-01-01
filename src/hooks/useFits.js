import { useLayoutEffect, useState } from "react"

export function useFits(boxRef, ghostRef, contentKey) {
  const [fits, setFits] = useState(true)
  useLayoutEffect(() => {
    const box = boxRef.current
    const ghost = ghostRef.current
    if (!box || !ghost) return
    let live = true
    const check = () => {
      if (live) setFits(ghost.scrollWidth <= box.clientWidth + 0.5)
    }
    const ro = new ResizeObserver(check)
    ro.observe(box)
    ro.observe(ghost)
    document.fonts?.ready.then(check, () => {})
    return () => {
      live = false
      ro.disconnect()
    }
  }, [boxRef, ghostRef, contentKey])
  return fits
}
