import { useId } from "react"
import { RING, hubRadius } from "../lib/ringGeometry"

const START = hubRadius() / ((RING.inner + RING.outer) / 2) - 1
const px = (n) => `${Math.round(n * START * 100) / 100}px`

export function RingGoo({ slices }) {
  const fid = `ir-goo-${useId().replace(/:/g, "")}`
  return (
    <svg className="ir-goo" viewBox="-50 -50 100 100" aria-hidden="true" focusable="false">
      <filter id={fid} filterUnits="userSpaceOnUse" x="-56" y="-56" width="112" height="112">
        <feGaussianBlur stdDeviation="2.2" />
        <feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9" />
      </filter>
      <g filter={`url(#${fid})`}>
        <circle className="ir-goo-src" r={hubRadius()} />
        {slices.map((s, i) => (
          <circle
            key={s.key}
            className="ir-goo-d"
            data-tone={s.tone}
            cx={s.at.x}
            cy={s.at.y}
            r="8"
            style={{ "--i": i, "--dx": px(s.at.x), "--dy": px(s.at.y) }}
          />
        ))}
      </g>
    </svg>
  )
}
