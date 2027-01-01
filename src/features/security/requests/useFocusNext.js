import { useCallback } from "react"

const itemOf = (root, attr, id) => root?.querySelector(`[data-${attr}="${CSS.escape(id)}"]`) ?? null

const focusTarget = (el) =>
  el.hasAttribute("tabindex") ? el : (el.querySelector("button, [href], input") ?? el)

export function useFocusNext(rootRef, fallbackRef, attr = "req") {
  const neighbors = useCallback(
    (id) => {
      const root = rootRef.current
      const me = itemOf(root, attr, id)
      if (!me) return []
      const state = me.dataset.state
      const sel = state ? `[data-${attr}][data-state="${state}"]` : `[data-${attr}]`
      const ids = [...root.querySelectorAll(sel)].map((el) => el.getAttribute(`data-${attr}`))
      const i = ids.indexOf(id)
      return [...ids.slice(i + 1), ...ids.slice(0, i).reverse()]
    },
    [rootRef, attr],
  )

  const refocus = useCallback(
    (order, delay = 0) =>
      setTimeout(() => {
        const root = rootRef.current
        for (const id of order) {
          const el = itemOf(root, attr, id)
          if (el) return focusTarget(el).focus()
        }
        fallbackRef.current?.focus()
      }, delay),
    [rootRef, fallbackRef, attr],
  )

  const returnTo = useCallback((el, delay = 250) => {
    setTimeout(() => el?.isConnected && el.focus(), delay)
  }, [])

  return { neighbors, refocus, returnTo }
}
