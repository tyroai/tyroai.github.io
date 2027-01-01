import { forwardRef, useRef } from "react"
import ArrowLeft01Icon from "@hugeicons/core-free-icons/ArrowLeft01Icon"
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon"
import { Button } from "./controls.jsx"
import { Orb } from "./Orb.jsx"
import { tx } from "./lib/format.js"

/** Sahne: kutusuz, kâğıdın kenarına kadar. height: "62vh" gibi (verilmezse 58vh) */
export const Stage = forwardRef(function Stage({ height, children, className = "", style, ...rest }, ref) {
  return <section ref={ref} className={`ty-stage ${className}`} style={{ ...(height ? { "--stage-h": height } : null), ...style }} {...rest}>{children}</section>
})
/** Sol üstte kahraman rakam. children: rakam (Num className="ty-big"); sub: fark ve en çok 3 sözcük */
export const Hero = ({ children, sub }) => <div className="ty-hero">{children}{sub && <div className="ty-hero-sub">{sub}</div>}</div>
/** Sahnenin altında yüzen cam hap. flow: sahnesiz sayfada içerikle birlikte alta yapışır */
export const Dock = ({ children, flow, label = tx("Görünüm", "View") }) => <div className="ty-dock" role="toolbar" aria-label={label} data-flow={flow || undefined}>{children}</div>

/** Eline alıp taşıyabileceğin nesne: ışık imleci izler. as: "button" | "div" | "a" */
export const Thing = forwardRef(function Thing({ as: As = "div", className = "", onPointerMove, ...rest }, ref) {
  const move = (e) => {
    const r = e.currentTarget.getBoundingClientRect()
    e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`)
    e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`)
    onPointerMove?.(e)
  }
  return <As ref={ref} type={As === "button" ? "button" : undefined} className={`ty-thing ${className}`} onPointerMove={move} {...rest} />
})

/** Raf: yatay nesne şeridi, kenardan kenara kayar */
export function Shelf({ children, label, step = 0.8 }) {
  const track = useRef(null)
  const by = (d) => track.current.scrollBy({ left: d * track.current.clientWidth * step, behavior: "smooth" })
  return (
    <div className="ty-shelf">
      <div ref={track} className="ty-shelf-track" role="list" aria-label={label}>{children}</div>
      <Button className="ty-shelf-step" icon={ArrowLeft01Icon} aria-label={tx("Önceki", "Previous")} onClick={() => by(-1)} style={{ left: "-0.5rem" }} />
      <Button className="ty-shelf-step" icon={ArrowRight01Icon} aria-label={tx("Sonraki", "Next")} onClick={() => by(1)} style={{ right: "-0.5rem" }} />
    </div>
  )
}
/** Boş durum: uyuyan küre, en çok 6 sözcük, bir eylem */
export const Empty = ({ children, action, mood = "sleep", size = 68 }) => <div className="ty-empty"><Orb size={size} mood={mood} shadow />{children && <p>{children}</p>}{action}</div>
