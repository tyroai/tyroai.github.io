import { useEffect, useLayoutEffect, useState } from "react"

const SIDE_FORM = 80
const SIDE_REM = 19.5
const remPx = () => parseFloat(getComputedStyle(document.documentElement).fontSize) || 16

export function useSummarySide(node, linesRem) {
  const [side, setSide] = useState(false)
  useLayoutEffect(() => {
    if (!node) return undefined
    const check = () => {
      const width = node.clientWidth / remPx()
      setSide(width >= SIDE_FORM && width >= linesRem + SIDE_REM)
    }
    check()
    const ro = new ResizeObserver(check)
    ro.observe(node)
    return () => ro.disconnect()
  }, [node, linesRem])
  return Boolean(node) && side
}

export function useScrollRoom(ref, on) {
  useEffect(() => {
    const el = ref.current
    const box = el?.closest(".overflow-y-auto")
    const frame = box?.closest("[role=dialog]")
    if (!on || !el || !box || !frame) return undefined
    const set = () => {
      const s = getComputedStyle(box)
      const height = frame.getBoundingClientRect().height
      const max = parseFloat(getComputedStyle(frame).maxHeight)
      const chrome = height - box.clientHeight
      const pad = parseFloat(s.paddingTop) + parseFloat(s.paddingBottom)
      const room = (Number.isFinite(max) ? max : height) - chrome - pad
      el.style.setProperty("--summary-max", `${Math.max(Math.round(room), 240)}px`)
    }
    const ro = new ResizeObserver(set)
    ro.observe(box)
    ro.observe(frame)
    window.addEventListener("resize", set)
    return () => {
      ro.disconnect()
      window.removeEventListener("resize", set)
    }
  }, [ref, on])
}
