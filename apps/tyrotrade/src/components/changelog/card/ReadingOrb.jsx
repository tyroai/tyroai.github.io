import { useEffect, useRef, useState } from "react"
import MascotOrb from "@/components/brand/mascot/MascotOrb"
import { mascotColorsForPalette } from "@/components/brand/mascot/mascotPalette"
import { usePalette } from "@/hooks/usePalette"
import "./ReadingOrb.css"


const ORB_RATIO = 342 / 440

export function ReadingOrb({ mode = "newspaper", paused = false }) {
  const { palette } = usePalette()
  const [handA, handB, handC] = mascotColorsForPalette(palette)
  const boxRef = useRef(null)
  const [box, setBox] = useState(0)

  useEffect(() => {
    const node = boxRef.current
    if (!node || typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(([entry]) => {
      const next = Math.round(entry.contentRect.height)
      setBox((current) => (next > 0 && next !== current ? next : current))
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  return (
    <div
      ref={boxRef}
      className="tyro-reader"
      aria-hidden="true"
      data-reading={mode}
      data-still={paused || undefined}
      style={{ "--reader-a": handA, "--reader-b": handB, "--reader-c": handC }}
    >
      <div className="reader-head">
        {box > 0 && (
          <MascotOrb
            paletteId={palette}
            size={box * ORB_RATIO}
            state="idle"
            expression="attentive"
            mesh
            glow={0.4}
            gloss={0.8}
            motion={!paused}
          />
        )}
      </div>
      {mode === "phone" ? (
        <div className="reader-phone" aria-hidden="true">
          <div className="reader-screen">
            <span className="reader-camera" />
            <div className="reader-feed">
              <b />
              <i />
              <i />
              <b />
              <i />
              <i />
            </div>
            <span className="reader-home" />
          </div>
          <span className="reader-thumb" />
        </div>
      ) : (
        <div className="reader-paper" aria-hidden="true">
          {
}
          <div className="reader-page reader-left">
            <strong>tyro</strong>
            <b />
            <i />
            <i />
            <i />
          </div>
          <div className="reader-page reader-right">
            <strong>Trade</strong>
            <i />
            <i />
            <b />
            <i />
          </div>
          <span className="reader-grip reader-grip-left" />
          <span className="reader-grip reader-grip-right" />
        </div>
      )}
    </div>
  )
}
