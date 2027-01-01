import { useCallback, useLayoutEffect, useRef } from "react"

export function useFitLevel<T extends HTMLElement>(max: number) {
  const node = useRef<T | null>(null)
  const fit = useCallback(() => {
    const el = node.current
    if (!el) return
    const boxes = [...el.querySelectorAll<HTMLElement>("[data-fit-box]")]
    const kids = [...el.children] as HTMLElement[]
    const over = () =>
      kids.some((c) => c.offsetTop + c.offsetHeight > el.offsetTop + el.clientHeight + 1) ||
      boxes.some((b) => b.scrollHeight > b.clientHeight + 1)
    let level = 0
    el.dataset.fit = "0"
    while (level < max && over()) {
      level += 1
      el.dataset.fit = String(level)
    }
  }, [max])

  useLayoutEffect(() => fit())

  return useCallback(
    (el: T | null) => {
      node.current = el
      if (!el) return
      fit()
      let live = true
      document.fonts?.ready.then(() => live && fit())
      const box = el.parentElement
      const ro = box && typeof ResizeObserver !== "undefined" ? new ResizeObserver(fit) : null
      if (box) ro?.observe(box)
      return () => {
        live = false
        ro?.disconnect()
        node.current = null
      }
    },
    [fit],
  )
}
