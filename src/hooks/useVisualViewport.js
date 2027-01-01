import { useEffect, useState } from "react"


const KEYBOARD_MIN_PX = 100

let baselineHeight = 0

function read() {
  const vv = window.visualViewport
  if (!vv) {
    return { height: window.innerHeight, offsetTop: 0, keyboardOffset: 0, keyboardUp: false }
  }
  const zoomed = (vv.scale ?? 1) > 1.05
  if (!zoomed) baselineHeight = Math.max(baselineHeight, vv.height)
  const shrink = Math.max(window.innerHeight - vv.height, baselineHeight - vv.height)
  return {
    height: vv.height,
    offsetTop: vv.offsetTop,
    keyboardOffset: Math.max(0, window.innerHeight - vv.height - vv.offsetTop),
    keyboardUp: !zoomed && shrink > KEYBOARD_MIN_PX,
  }
}

function editableFocused() {
  const el = typeof document === "undefined" ? null : document.activeElement
  if (!el) return false
  return el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable === true
}

function same(a, b) {
  return (
    a.height === b.height &&
    a.offsetTop === b.offsetTop &&
    a.keyboardOffset === b.keyboardOffset &&
    a.keyboardUp === b.keyboardUp
  )
}

export function useVisualViewport() {
  const [state, setState] = useState(() => {
    if (typeof window === "undefined") {
      return { height: 0, offsetTop: 0, keyboardOffset: 0, keyboardUp: false }
    }
    return read()
  })

  useEffect(() => {
    if (typeof window === "undefined") return
    const vv = window.visualViewport
    if (!vv) return
    function update() {
      setState((prev) => {
        const next = read()
        return same(prev, next) ? prev : next
      })
    }
    const orientation = window.matchMedia?.("(orientation: portrait)")
    function onOrientation() {
      baselineHeight = 0
      update()
    }
    function onWindowResize() {
      if (editableFocused()) return
      baselineHeight = 0
      update()
    }
    vv.addEventListener("resize", update)
    vv.addEventListener("scroll", update)
    window.addEventListener("resize", onWindowResize)
    orientation?.addEventListener?.("change", onOrientation)
    return () => {
      vv.removeEventListener("resize", update)
      vv.removeEventListener("scroll", update)
      window.removeEventListener("resize", onWindowResize)
      orientation?.removeEventListener?.("change", onOrientation)
    }
  }, [])

  return state
}
