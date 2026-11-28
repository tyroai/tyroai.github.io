import { useEffect, useId, useRef } from "react"
import "./notchKadran.css"

const W = 90
const H = 420

/**
 * Çentiğin Kadran kabuğu: Kadran'daki kartlarla aynı beyaz cam (dikey açık degrade, kenarda ışık
 * çizgisi, yumuşak gölge). Fareyle üstüne gelince imlecin yerinde camın içinde ışık ve kenarda
 * paletin degradesiyle parlama (kartların `useGlassHover`ı gibi). Silüet `NotchShell`in yolu;
 * ışıkların merkezi SVG degradesine doğrudan yazılır (karede bir; React durumu yok). Azaltılmış
 * harekette ışık imleci izlemez, üstte sabit durur.
 */
export function NotchKadranSkin({ path, layer }) {
  const uid = useId().replace(/:/g, "")
  const svg = useRef(null)
  const spot = useRef(null)
  const glow = useRef(null)
  const id = (k) => `kdn-${k}-${uid}`

  useEffect(() => {
    const el = svg.current
    const host = el?.parentElement
    if (!host || !matchMedia("(hover: hover) and (pointer: fine)").matches) return
    const still = matchMedia("(prefers-reduced-motion: reduce)")
    let raf = 0
    let pos = null
    const place = () => {
      raf = 0
      if (!pos) return
      const r = el.getBoundingClientRect()
      const x = ((pos[0] - r.left) / r.width) * W
      const y = ((pos[1] - r.top) / r.height) * H
      for (const g of [spot.current, glow.current]) {
        g?.setAttribute("cx", x.toFixed(1))
        g?.setAttribute("cy", y.toFixed(1))
      }
    }
    const move = (e) => {
      if (e.pointerType !== "mouse") return
      host.setAttribute("data-hov", "")
      if (still.matches) return
      pos = [e.clientX, e.clientY]
      if (!raf) raf = requestAnimationFrame(place)
    }
    const leave = () => host.removeAttribute("data-hov")
    host.addEventListener("pointermove", move, { passive: true })
    host.addEventListener("pointerleave", leave)
    return () => {
      cancelAnimationFrame(raf)
      host.removeEventListener("pointermove", move)
      host.removeEventListener("pointerleave", leave)
      leave()
    }
  }, [])

  return (
    <svg
      ref={svg}
      aria-hidden="true"
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="none"
      className="kdn-skin pointer-events-none absolute inset-x-0 -z-10 w-full overflow-visible"
      style={layer}
    >
      <defs>
        <linearGradient id={id("fill")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className="kdn-fill-1" />
          <stop offset="1" className="kdn-fill-2" />
        </linearGradient>
        <linearGradient id={id("rim")} x1="0" y1="0" x2="0.45" y2="1">
          <stop offset="0" className="kdn-rim-1" />
          <stop offset="0.38" className="kdn-rim-2" />
          <stop offset="0.62" className="kdn-rim-3" />
          <stop offset="1" className="kdn-rim-4" />
        </linearGradient>
        <radialGradient
          ref={spot}
          id={id("spot")}
          gradientUnits="userSpaceOnUse"
          cx={W / 2}
          cy="0"
          r="70"
        >
          <stop offset="0" className="kdn-spot-1" />
          <stop offset="0.7" className="kdn-spot-2" />
        </radialGradient>
        <radialGradient
          ref={glow}
          id={id("glow")}
          gradientUnits="userSpaceOnUse"
          cx={W / 2}
          cy="0"
          r="150"
        >
          <stop offset="0" style={{ stopColor: "var(--brand-from)", stopOpacity: 0.85 }} />
          <stop offset="0.3" style={{ stopColor: "var(--brand-via)", stopOpacity: 0.78 }} />
          <stop offset="0.56" style={{ stopColor: "var(--brand-to)", stopOpacity: 0.62 }} />
          <stop offset="0.8" style={{ stopColor: "var(--brand-to)", stopOpacity: 0 }} />
        </radialGradient>
      </defs>
      <path d={path} className="kdn-body" fill={`url(#${id("fill")})`} />
      <path d={path} className="kdn-spot" fill={`url(#${id("spot")})`} />
      <path
        d={path}
        fill="none"
        stroke={`url(#${id("rim")})`}
        strokeWidth="1.5"
        vectorEffect="non-scaling-stroke"
      />
      <path
        d={path}
        className="kdn-glow"
        fill="none"
        stroke={`url(#${id("glow")})`}
        strokeWidth="1.5"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}

export default NotchKadranSkin
