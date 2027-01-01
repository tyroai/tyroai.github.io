import { useId } from "react"
import { RING, hubRadius } from "../lib/ringGeometry"

// Damlanın yola çıktığı yer: ortadaki dairenin kenarı, dilimin açısında (merkezden oran).
const START = hubRadius() / ((RING.inner + RING.outer) / 2) - 1
const px = (n) => `${Math.round(n * START * 100) / 100}px`

/**
 * Halka menünün YAPIŞKAN açılışı: ortadaki dairenin kenarında sıvı bir halka şişer, her dilimin
 * yerine renkli bir damla kopup akar (saat yönünde sırayla). Eşik filtresi (bulanıklaştır + keskin
 * alfa) YALNIZ bu katmanda; dilimlerin yazısı net kalır. Damlalar dilim belirince söner, katman
 * gizlenir: filtrenin içinde sürekli hareket yok (`performance.md`). Birimler halkanın viewBox'ı.
 */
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
