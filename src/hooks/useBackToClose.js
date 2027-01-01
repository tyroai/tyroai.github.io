import { useEffect, useRef } from "react"

let settling = null

export const onBackStep = () => Boolean(window.history.state?.backToClose)

export function afterBackSettles(fn) {
  setTimeout(() => (settling ?? Promise.resolve()).then(fn), 0)
}

export function useBackToClose(active, onBack) {
  const cb = useRef(onBack)
  useEffect(() => {
    cb.current = onBack
  })
  useEffect(() => {
    if (!active) return undefined
    const mark = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
    const ours = () => window.history.state?.backToClose === mark
    const push = () => window.history.pushState({ ...window.history.state, backToClose: mark }, "")
    const onPop = () => {
      if (!ours() && cb.current?.() === false) push()
    }
    let live = true
    afterBackSettles(() => {
      if (!live) return
      push()
      window.addEventListener("popstate", onPop)
    })
    return () => {
      live = false
      window.removeEventListener("popstate", onPop)
      if (!ours()) return
      settling = new Promise((done) =>
        window.addEventListener(
          "popstate",
          () => {
            settling = null
            done()
          },
          { once: true },
        ),
      )
      window.history.back()
    }
  }, [active])
}
