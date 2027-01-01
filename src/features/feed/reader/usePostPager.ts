import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react"

const ALIGNED = 2
const IDLE = 120

const reduced = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches

function offset(scroller: HTMLElement, pane: Element): number {
  return pane.getBoundingClientRect().left - scroller.getBoundingClientRect().left
}

function paneOf(scroller: HTMLElement, id: string): HTMLElement | null {
  for (const pane of scroller.children) {
    if ((pane as HTMLElement).dataset.postId === id) return pane as HTMLElement
  }
  return null
}

export function usePostPager(
  currentId: string | null,
  layoutKey: string,
  onSettle: (id: string) => void,
) {
  const [el, setEl] = useState<HTMLDivElement | null>(null)
  const current = useRef(currentId)
  const asked = useRef<string | null>(null)
  const settle = useRef(onSettle)
  useEffect(() => {
    settle.current = onSettle
  })

  const center = useCallback(() => {
    const pane = el && current.current ? paneOf(el, current.current) : null
    const dx = el && pane ? offset(el, pane) : 0
    if (el && Math.abs(dx) > ALIGNED) el.scrollBy({ left: dx, behavior: "instant" })
  }, [el])

  useLayoutEffect(() => {
    current.current = currentId
    asked.current = null
    center()
  }, [currentId, layoutKey, center])

  useEffect(() => {
    if (!el) return undefined
    let timer = 0
    const check = () => {
      window.clearTimeout(timer)
      for (const pane of el.children) {
        if (Math.abs(offset(el, pane)) > ALIGNED) continue
        const id = (pane as HTMLElement).dataset.postId
        if (id && id !== current.current && id !== asked.current) {
          asked.current = id
          settle.current(id)
        }
        return
      }
    }
    const onScroll = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(check, IDLE)
    }
    let width = el.clientWidth
    const resize = new ResizeObserver(() => {
      if (el.clientWidth === width) return
      width = el.clientWidth
      center()
    })
    resize.observe(el)
    el.addEventListener("scroll", onScroll, { passive: true })
    el.addEventListener("scrollend", check)
    return () => {
      window.clearTimeout(timer)
      resize.disconnect()
      el.removeEventListener("scroll", onScroll)
      el.removeEventListener("scrollend", check)
    }
  }, [el, center])

  const go = useCallback(
    (id: string) => {
      const pane = el ? paneOf(el, id) : null
      if (!el || !pane || reduced()) {
        settle.current(id)
        return
      }
      el.scrollBy({ left: offset(el, pane), behavior: "smooth" })
    },
    [el],
  )

  return { ref: setEl, go }
}
