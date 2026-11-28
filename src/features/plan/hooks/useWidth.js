import { useLayoutEffect, useState } from "react"

/** Öğenin genişliği (px); kap boyu değişince yeniden ölçülür. Ölçülmeden önce `Infinity`. */
export function useWidth(ref) {
  const [width, setWidth] = useState(Infinity)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el || typeof ResizeObserver === "undefined") return undefined
    const ro = new ResizeObserver(() => setWidth(el.clientWidth))
    ro.observe(el)
    setWidth(el.clientWidth)
    return () => ro.disconnect()
  }, [ref])
  return width
}
