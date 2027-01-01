import { useEffect, useState } from "react"

function edgesOf(el) {
  const max = el.scrollWidth - el.clientWidth
  if (max <= 1) return ""
  const x = Math.abs(el.scrollLeft)
  return x <= 1 ? "end" : x >= max - 1 ? "start" : "both"
}

export function useEdgeFade(ref) {
  const [edges, setEdges] = useState("")
  useEffect(() => {
    const el = ref.current
    if (!el) return undefined
    const update = () => setEdges(edgesOf(el))
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    el.addEventListener("scroll", update, { passive: true })
    return () => {
      ro.disconnect()
      el.removeEventListener("scroll", update)
    }
  }, [ref])
  return edges || undefined
}
