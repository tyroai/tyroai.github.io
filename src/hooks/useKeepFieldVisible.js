import { useEffect } from "react"
import { revealInScroller } from "@/lib/revealInScroller"
import { isEntry } from "@/lib/textEntry"

export function useKeepFieldVisible(body, viewportKey) {
  useEffect(() => {
    if (!body) return undefined
    const calm = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    const reveal = (el) => {
      if (isEntry(el) && body.contains(el))
        revealInScroller(body, el, { behavior: calm ? "auto" : "smooth" })
    }
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => reveal(document.activeElement))
    })
    let timer = 0
    const onFocusIn = (e) => {
      clearTimeout(timer)
      timer = window.setTimeout(() => reveal(e.target), 80)
    }
    body.addEventListener("focusin", onFocusIn)
    return () => {
      cancelAnimationFrame(frame)
      clearTimeout(timer)
      body.removeEventListener("focusin", onFocusIn)
    }
  }, [body, viewportKey])
}
