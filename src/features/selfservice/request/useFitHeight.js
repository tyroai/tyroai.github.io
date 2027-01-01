import { useCallback } from "react"

const SETTLE = ["pointerdown", "keydown", "input", "drop"]

export function useFitHeight(active) {
  return useCallback(
    (scroller) => {
      const box = scroller?.parentElement
      const inner = scroller?.firstElementChild
      if (!active || !box || !inner) return undefined
      let settled = false
      const measure = () => {
        if (settled) return
        const pad = getComputedStyle(scroller)
        const chrome = box.offsetHeight - scroller.offsetHeight
        const body = inner.offsetHeight + parseFloat(pad.paddingTop) + parseFloat(pad.paddingBottom)
        box.style.setProperty("--fit", `${Math.ceil(chrome + body)}px`)
      }
      const settle = () => {
        settled = true
      }
      measure()
      for (const type of SETTLE) box.addEventListener(type, settle, true)
      const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure)
      ro?.observe(inner)
      return () => {
        ro?.disconnect()
        for (const type of SETTLE) box.removeEventListener(type, settle, true)
        box.style.removeProperty("--fit")
      }
    },
    [active],
  )
}
