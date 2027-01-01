import { useLayoutEffect, useState } from "react"
import { layoutFor } from "./stageModel"

export function useStageLayout(ref) {
  const [layout, setLayout] = useState("pairs")
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return undefined
    const read = () => {
      const r = el.getBoundingClientRect()
      setLayout(layoutFor(r.width, r.height))
    }
    read()
    if (typeof ResizeObserver === "undefined") return undefined
    const ro = new ResizeObserver(read)
    ro.observe(el)
    return () => ro.disconnect()
  }, [ref])
  return layout
}
