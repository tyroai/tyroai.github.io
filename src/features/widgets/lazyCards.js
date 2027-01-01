import { useEffect, useLayoutEffect, useState } from "react"

const MARGIN = 200
const IDLE_START = 2500
const IDLE_STEP = 120
export const EAGER_CARDS = 6
export const EMPTY = new Set()

const scrollRootOf = (el) => el?.closest(".ms-scroll") ?? null

export function useFarCards(gridRef, off, long) {
  const [far, setFar] = useState(() => (off || !long ? EMPTY : null))
  useLayoutEffect(() => {
    if (far) return
    const measure = () => {
      const grid = gridRef.current
      const root = scrollRootOf(grid)
      const limit = (root ? root.getBoundingClientRect().bottom : window.innerHeight) + MARGIN
      const ids = new Set()
      for (const el of grid?.querySelectorAll(":scope > [data-widget-slot]") ?? []) {
        if (el.getBoundingClientRect().top > limit) ids.add(el.dataset.widgetSlot)
      }
      setFar(ids)
    }
    measure()
  }, [far, gridRef])
  if (off && far?.size) setFar(EMPTY)
  return off ? EMPTY : far
}

export function useMountWhenNear(placeholderRef, waiting, order) {
  const [near, setNear] = useState(false)
  useEffect(() => {
    const el = placeholderRef.current
    if (!waiting || near || !el) return undefined
    const show = () => setNear(true)
    let io = null
    if (typeof IntersectionObserver !== "undefined") {
      io = new IntersectionObserver((entries) => entries.some((e) => e.isIntersecting) && show(), {
        root: scrollRootOf(el),
        rootMargin: `${MARGIN}px 0px`,
      })
      io.observe(el)
    }
    let idle = 0
    const timer = window.setTimeout(
      () => {
        idle = window.requestIdleCallback ? window.requestIdleCallback(show, { timeout: 1000 }) : 0
        if (!window.requestIdleCallback) show()
      },
      IDLE_START + order * IDLE_STEP,
    )
    return () => {
      io?.disconnect()
      window.clearTimeout(timer)
      if (idle) window.cancelIdleCallback(idle)
    }
  }, [placeholderRef, waiting, near, order])
  return near
}
