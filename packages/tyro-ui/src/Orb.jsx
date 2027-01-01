import { useEffect, useId, useRef } from "react"
import { isCalm } from "./lib/hooks.js"

const eyes = new Set()
let bound = false
/** Tek dinleyici: bütün küreler aynı imleci izler. */
function watch() {
  if (bound) return
  bound = true
  let x = 0, y = 0, queued = false
  const paint = () => {
    queued = false
    for (const el of eyes) {
      const r = el.getBoundingClientRect()
      if (!r.width) continue
      const dx = x - (r.left + r.width / 2), dy = y - (r.top + r.height / 2)
      const d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 260)
      el.style.setProperty("--ex", ((dx / d) * 13 * k).toFixed(2))
      el.style.setProperty("--ey", ((dy / d) * 10 * k).toFixed(2))
    }
  }
  window.addEventListener("pointermove", (e) => { x = e.clientX; y = e.clientY; if (!queued) { queued = true; requestAnimationFrame(paint) } }, { passive: true })
}

/**
 * TYRO'nun küresi: camsı siyah, kenarında uygulamanın ışığı. Gözleri imleci izler.
 * mood: idle · think (kenarındaki ışık yavaşça soluk alır) · happy · sleep · look ({x,y} yönü `look` ile)
 */
export function Orb({ size = 40, mood = "idle", follow = true, look, shadow = false, className = "", style, title }) {
  const id = `ty${useId().replace(/[^a-z0-9]/gi, "")}`
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    if (!el || !follow || look || isCalm()) return undefined
    watch()
    eyes.add(el)
    return () => eyes.delete(el)
  }, [follow, look])
  const vars = look ? { "--ex": look.x * 13, "--ey": look.y * 10 } : null
  return (
    <svg ref={ref} viewBox="0 0 200 200" width={size} height={size} className={`ty-orb ${className}`} data-mood={mood} style={{ ...vars, ...style }} role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <defs>
        <radialGradient id={`${id}b`} cx="0.33" cy="0.27" r="0.86">
          <stop offset="0" stopColor="#5d5d6b" /><stop offset=".24" stopColor="#292932" /><stop offset=".6" stopColor="#0f0f14" /><stop offset="1" stopColor="#020203" />
        </radialGradient>
        <radialGradient id={`${id}g`} cx="0.62" cy="0.98" r="0.56">
          <stop offset="0" style={{ stopColor: "var(--ty-light-hi)" }} stopOpacity=".85" /><stop offset=".5" style={{ stopColor: "var(--ty-light)" }} stopOpacity=".28" /><stop offset="1" style={{ stopColor: "var(--ty-light)" }} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}r`} x1=".14" y1=".08" x2=".88" y2=".94">
          <stop offset="0" stopColor="#fff" stopOpacity=".95" /><stop offset=".3" style={{ stopColor: "var(--ty-light-hi)" }} stopOpacity=".5" /><stop offset=".58" style={{ stopColor: "var(--ty-light)" }} stopOpacity=".25" /><stop offset="1" style={{ stopColor: "var(--ty-light-hi)" }} stopOpacity=".95" />
        </linearGradient>
        <radialGradient id={`${id}s`}><stop offset="0" stopColor="#fff" stopOpacity=".62" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
        <clipPath id={`${id}c`}><circle cx="100" cy="100" r="92" /></clipPath>
        {mood === "think" && <radialGradient id={`${id}t`}><stop offset=".66" style={{ stopColor: "var(--ty-light-hi)" }} stopOpacity="0" /><stop offset=".74" style={{ stopColor: "var(--ty-light-hi)" }} stopOpacity=".95" /><stop offset=".8" style={{ stopColor: "var(--ty-light-hi)" }} stopOpacity=".42" /><stop offset="1" style={{ stopColor: "var(--ty-light-hi)" }} stopOpacity="0" /></radialGradient>}
        {shadow && <radialGradient id={`${id}h`}><stop offset="0" stopColor="#000" stopOpacity=".38" /><stop offset="1" stopColor="#000" stopOpacity="0" /></radialGradient>}
      </defs>
      {shadow && <ellipse cx="112" cy="190" rx="78" ry="15" fill={`url(#${id}h)`} />}
      <circle cx="100" cy="100" r="92" fill={`url(#${id}b)`} />
      <g clipPath={`url(#${id}c)`}>
        <circle cx="100" cy="100" r="92" fill={`url(#${id}g)`} />
        <ellipse className="ty-orb-shine" cx="66" cy="48" rx="46" ry="24" transform="rotate(-30 66 48)" fill={`url(#${id}s)`} />
      </g>
      <circle cx="100" cy="100" r="90.6" fill="none" stroke={`url(#${id}r)`} strokeWidth="2.6" />
      {mood === "think" && <circle className="ty-orb-think" cx="100" cy="100" r="124" fill={`url(#${id}t)`} />}
      <g className="ty-orb-eyes">
        <g className="ty-orb-open"><ellipse cx="80.5" cy="110" rx="12" ry="12" /><ellipse cx="121.5" cy="110" rx="12" ry="12" /></g>
        <g className="ty-orb-line"><path d="M69 111h23M110 111h23" /></g>
        <g className="ty-orb-arc"><path d="M68 115q12.500-19 25 0M109 115q12.500-19 25 0" /></g>
      </g>
    </svg>
  )
}
