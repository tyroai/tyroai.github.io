import { useLayoutEffect, type RefObject } from "react"

export function useTitleFit(ref: RefObject<HTMLElement | null>, content: string): void {
  useLayoutEffect(() => {
    const el = ref.current
    const box = el?.parentElement
    if (!el || !box) return undefined
    let width = -1
    const check = () => {
      width = box.clientWidth
      delete el.dataset.fit
      if (el.scrollWidth > el.clientWidth + 0.5) el.dataset.fit = "sm"
    }
    check()
    const ro = new ResizeObserver(() => {
      if (box.clientWidth !== width) check()
    })
    ro.observe(box)
    void document.fonts?.ready.then(check)
    return () => ro.disconnect()
  }, [ref, content])
}
