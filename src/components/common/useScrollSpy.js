import { useCallback, useEffect, useRef, useState } from "react"

export function useScrollSpy(scroller, ids, enabled = true) {
  const [active, setActive] = useState(null)
  const [endEl, setEndEl] = useState(null)
  const lock = useRef({ until: 0, timer: 0, settle: null, held: null })
  const key = ids.join("|")

  useEffect(() => {
    const root = scroller
    const list = key ? key.split("|") : []
    if (!enabled || !root || list.length === 0 || typeof IntersectionObserver === "undefined") {
      return undefined
    }
    const state = lock.current
    const live = new Set()
    let atEnd = false
    const settle = () => {
      if (performance.now() < state.until) return
      const last = [...list].reverse().find((i) => live.has(i))
      const id = atEnd && last !== state.held ? list[list.length - 1] : (last ?? list[0])
      if (id) setActive(id)
    }
    state.settle = settle
    const band = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) live.add(e.target.id)
          else live.delete(e.target.id)
        }
        settle()
      },
      { root, rootMargin: "0px 0px -70% 0px" },
    )
    for (const id of list) {
      const el = document.getElementById(id)
      if (el) band.observe(el)
    }
    const end = new IntersectionObserver(
      ([e]) => {
        atEnd = e.isIntersecting
        settle()
      },
      { root },
    )
    if (endEl) end.observe(endEl)
    return () => {
      band.disconnect()
      end.disconnect()
      state.settle = null
    }
  }, [scroller, key, enabled, endEl])

  useEffect(() => {
    const state = lock.current
    return () => window.clearTimeout(state.timer)
  }, [])

  const hold = useCallback((id, ms = 900) => {
    const state = lock.current
    state.until = performance.now() + ms
    state.held = id
    setActive(id)
    window.clearTimeout(state.timer)
    state.timer = window.setTimeout(() => state.settle?.(), ms + 50)
  }, [])

  return { active: enabled ? (active ?? ids[0] ?? null) : null, hold, watchEnd: setEndEl }
}
