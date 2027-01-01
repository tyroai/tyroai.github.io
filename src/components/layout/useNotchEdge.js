import { useEffect } from "react"

export function useNotchEdge(mainRef) {
  useEffect(() => {
    const main = mainRef.current
    const row = main?.parentElement
    if (!main || !row) return undefined
    const place = () => {
      const box = main.getBoundingClientRect()
      const rowRight = row.getBoundingClientRect().right
      const dock = box.width > 0 ? Math.max(0, rowRight - box.right) : 0
      const gap = Math.max(0, document.documentElement.clientWidth - rowRight)
      row.style.setProperty("--notch-edge", `${dock > 0 ? dock + Math.min(gap, dock) : 0}px`)
      row.style.setProperty("--notch-dock", `${dock}px`)
    }
    place()
    const observer = new ResizeObserver(place)
    observer.observe(main)
    window.addEventListener("resize", place)
    return () => {
      observer.disconnect()
      window.removeEventListener("resize", place)
      row.style.removeProperty("--notch-edge")
      row.style.removeProperty("--notch-dock")
    }
  }, [mainRef])
}
