import { useEffect, useState } from "react"


const KEYBOARD_MIN_PX = 100

function read() {
  const vv = window.visualViewport
  if (!vv) {
    return {
      height: window.innerHeight,
      offsetTop: 0,
      keyboardOffset: 0,
      keyboardUp: false,
      zoomed: false,
    }
  }
  const hidden = window.innerHeight - vv.height
  const zoomed = (vv.scale || 1) > 1.01
  const keyboardUp = !zoomed && hidden > KEYBOARD_MIN_PX
  return {
    height: vv.height,
    offsetTop: vv.offsetTop,
    keyboardOffset: Math.max(0, hidden - vv.offsetTop),
    keyboardUp,
    zoomed,
  }
}

function same(a, b) {
  return (
    a.height === b.height &&
    a.offsetTop === b.offsetTop &&
    a.keyboardOffset === b.keyboardOffset &&
    a.keyboardUp === b.keyboardUp &&
    a.zoomed === b.zoomed
  )
}

export function useVisualViewport() {
  const [state, setState] = useState(() => {
    if (typeof window === "undefined") {
      return { height: 0, offsetTop: 0, keyboardOffset: 0, keyboardUp: false, zoomed: false }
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
    vv.addEventListener("resize", update)
    vv.addEventListener("scroll", update)
    return () => {
      vv.removeEventListener("resize", update)
      vv.removeEventListener("scroll", update)
    }
  }, [])

  return state
}
