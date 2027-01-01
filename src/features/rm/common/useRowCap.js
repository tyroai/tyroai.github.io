import { useLayoutEffect, useRef } from "react"

const PEEK = 24

export function useRowCap(n, key) {
  const ref = useRef(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const measure = () => {
      const rows = el.querySelectorAll("[data-row]")
      if (rows.length <= n) {
        el.style.height = ""
        return
      }
      const top = el.getBoundingClientRect().top - el.scrollTop
      const bottom = rows[n - 1].getBoundingClientRect().bottom - top
      el.style.height = `${Math.ceil(bottom + PEEK)}px`
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [n, key])
  return ref
}
