import { useLayoutEffect, useRef, useState } from "react"

const KEEP = 8
const ROOM = 24

export function useTrayFits(free, tray, estimate) {
  const [fits, setFits] = useState(true)
  const fitsRef = useRef(true)
  const openWidth = useRef(0)
  useLayoutEffect(() => {
    if (!free) return undefined
    openWidth.current = 0
    const check = () => {
      const room = free.getBoundingClientRect().width
      const now = tray.current?.getBoundingClientRect().width ?? 0
      let next
      if (fitsRef.current) {
        openWidth.current = now
        next = room >= KEEP
      } else {
        next = room - (Math.max(openWidth.current, estimate) - now) >= ROOM
      }
      fitsRef.current = next
      setFits(next)
    }
    check()
    const ro = new ResizeObserver(check)
    ro.observe(free)
    return () => ro.disconnect()
  }, [free, tray, estimate])
  return fits
}
