import { useEffect, useLayoutEffect } from "react"

const MAX = 19
const MIN = 15

function fitText(box, text, { max = MAX, min = MIN } = {}) {
  if (!box || !text) return
  const cs = getComputedStyle(box)
  const room = box.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom)
  const fits = (px) => {
    text.style.fontSize = `${px}px`
    return text.offsetHeight <= room
  }
  const done = (px) => text.style.setProperty("--welcome-scale", String(px / MAX))
  if (fits(max)) return done(max)
  let lo = min
  let hi = max
  while (hi - lo > 0.5) {
    const mid = (lo + hi) / 2
    if (fits(mid)) lo = mid
    else hi = mid
  }
  text.style.fontSize = `${lo}px`
  done(lo)
}

export function useFitText(boxRef, textRef, range) {
  useLayoutEffect(() => fitText(boxRef.current, textRef.current, range))
  useEffect(() => {
    const box = boxRef.current
    if (!box || typeof ResizeObserver === "undefined") return undefined
    const ro = new ResizeObserver(() => fitText(boxRef.current, textRef.current, range))
    ro.observe(box)
    return () => ro.disconnect()
  }, [boxRef, textRef, range])
}
