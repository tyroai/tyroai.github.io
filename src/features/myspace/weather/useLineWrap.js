import { useLayoutEffect, useState } from "react"

export function useLineWrap() {
  const [el, ref] = useState(null)
  const [wrapped, setWrapped] = useState(false)
  useLayoutEffect(() => {
    if (!el || typeof ResizeObserver === "undefined") return undefined
    const check = () => {
      const line = parseFloat(getComputedStyle(el).lineHeight)
      setWrapped(line > 0 && el.getBoundingClientRect().height > line * 1.5)
    }
    check()
    const observer = new ResizeObserver(check)
    observer.observe(el)
    return () => observer.disconnect()
  }, [el])
  return [ref, wrapped]
}
