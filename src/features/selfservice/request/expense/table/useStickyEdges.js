import { useLayoutEffect } from "react"

export function useStickyEdges(ref) {
  useLayoutEffect(() => {
    const el = ref.current
    const box = el?.closest(".overflow-y-auto")
    if (!el || !box) return undefined
    const set = () => {
      const s = getComputedStyle(box)
      el.style.setProperty("--xg-top", `-${s.paddingTop}`)
      el.style.setProperty("--xg-bottom", `-${s.paddingBottom}`)
    }
    set()
    window.addEventListener("resize", set)
    return () => window.removeEventListener("resize", set)
  }, [ref])
}
