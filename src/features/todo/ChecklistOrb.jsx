import { useEffect, useRef, useState } from "react"
import MascotOrb from "@/components/brand/mascot/MascotOrb"
import { mascotColorsForPalette } from "@/components/brand/mascot/mascotPalette"
import { usePalette } from "@/hooks/usePalette"
import "./ChecklistOrb.css"

const ORB_RATIO = 342 / 440

export function ChecklistOrb({ checked = 0, celebrate = false, busy = false }) {
  const { palette } = usePalette()
  const [a, b, c] = mascotColorsForPalette(palette)
  const boxRef = useRef(null)
  const [box, setBox] = useState(0)

  useEffect(() => {
    const node = boxRef.current
    if (!node || typeof ResizeObserver === "undefined") return undefined
    const observer = new ResizeObserver(([entry]) => {
      const next = Math.round(entry.contentRect.width)
      setBox((current) => (next > 0 && next !== current ? next : current))
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  const state = celebrate ? "success" : busy ? "working" : "idle"

  return (
    <div
      ref={boxRef}
      className="tyro-todo-orb"
      aria-hidden="true"
      data-celebrate={celebrate || undefined}
      style={{ "--todo-a": a, "--todo-b": b, "--todo-c": c }}
    >
      <div className="todo-head">
        {box > 0 && (
          <MascotOrb
            paletteId={palette}
            size={box * ORB_RATIO}
            state={state}
            mesh
            glow={0.45}
            gloss={0.8}
            followPointer="page"
            glasses
          />
        )}
      </div>
      <div className="todo-board">
        <span className="todo-clip" />
        {[0, 1, 2].map((i) => (
          <div key={i} className="todo-row" data-on={i < checked || undefined}>
            <span className="todo-box">
              <svg viewBox="0 0 12 12">
                <path d="M2.4 6.4l2.4 2.4 4.8-5" />
              </svg>
            </span>
            <span className="todo-line" />
          </div>
        ))}
        {
}
        <span className="todo-grip todo-grip-left" />
        <span className="todo-grip todo-grip-right" />
      </div>
      <div className="todo-sparks">
        <i />
        <i />
        <i />
      </div>
    </div>
  )
}
