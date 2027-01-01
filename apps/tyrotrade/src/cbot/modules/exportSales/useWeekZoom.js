import { useEffect, useRef, useState } from "react"
import { selectRange, zoomRange } from "./zoom"

const PLOT_LEFT = 54
const PLOT_RIGHT = 12

function fraction(box, clientX) {
  const rect = box.getBoundingClientRect()
  return (clientX - rect.left - PLOT_LEFT) / Math.max(1, rect.width - PLOT_LEFT - PLOT_RIGHT)
}

export function useWeekZoom(data, boxRef) {
  const n = data.length
  const [range, setRange] = useState(null)
  const [drag, setDrag] = useState(null)
  const [seen, setSeen] = useState(data)
  if (seen !== data) {
    setSeen(data)
    setRange(null)
    setDrag(null)
  }
  const offset = range?.from ?? 0
  const shown = range ? data.slice(range.from, range.to + 1) : data

  const live = useRef({ range, n })
  useEffect(() => {
    live.current = { range, n }
  })
  useEffect(() => {
    const box = boxRef.current
    if (!box) return undefined
    const onWheel = (e) => {
      if (!(e.ctrlKey || e.metaKey) || live.current.n < 2) return
      e.preventDefault()
      const anchor = fraction(box, e.clientX)
      const factor = e.deltaY < 0 ? 0.8 : 1.25
      setRange(zoomRange(live.current.range, live.current.n, anchor, factor))
    }
    box.addEventListener("wheel", onWheel, { passive: false })
    return () => box.removeEventListener("wheel", onWheel)
  }, [boxRef])

  const indexAt = (event) => {
    const box = boxRef.current
    if (!box || !event || shown.length < 2) return null
    const f = Math.min(1, Math.max(0, fraction(box, event.clientX)))
    return offset + Math.round(f * (shown.length - 1))
  }
  const down = (_, event) => {
    const i = indexAt(event)
    if (i !== null) setDrag({ a: i, b: i })
  }
  const move = (_, event) => {
    const i = drag ? indexAt(event) : null
    if (i !== null) setDrag({ ...drag, b: i })
  }
  const up = () => {
    if (drag) {
      const next = selectRange(drag.a, drag.b, n)
      if (next) setRange(next)
    }
    setDrag(null)
  }

  return {
    data: shown,
    zoomed: range !== null,
    selection: drag && drag.a !== drag.b ? { x1: data[Math.min(drag.a, drag.b)]?.week, x2: data[Math.max(drag.a, drag.b)]?.week } : null,
    handlers: { onMouseDown: down, onMouseMove: move, onMouseUp: up, onMouseLeave: () => setDrag(null) },
    reset: () => setRange(null),
  }
}
