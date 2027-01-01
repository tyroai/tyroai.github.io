// Yaka ipi: masada duran dokuma şerit. Kart çekilince peşinden gelir, gerilir, bırakılınca kıvrılıp kalır.
import { useEffect, useRef } from "react"
import { pal } from "../brand/index.js"
import { useDesk } from "./Item.jsx"

const M = 15
const path = (p) => { let d = `M${p[0].x.toFixed(1)} ${p[0].y.toFixed(1)}`; for (let i = 1; i < p.length - 1; i++) d += `Q${p[i].x.toFixed(1)} ${p[i].y.toFixed(1)} ${((p[i].x + p[i + 1].x) / 2).toFixed(1)} ${((p[i].y + p[i + 1].y) / 2).toFixed(1)}`; const e = p[p.length - 1]; return `${d}L${e.x.toFixed(1)} ${e.y.toFixed(1)}` }
export function Strap({ identity: me }) {
  const { lamp, spots } = useDesk(), box = useRef(null), p = pal(me.palette)
  useEffect(() => {
    let ropes = null, size = ""
    const g = box.current, lines = [...g.querySelectorAll("[data-rope]")], casts = [...g.querySelectorAll("[data-cast]")]
    const start = (b, u) => { const { w, h } = lamp.size, x0 = spots.yaka.x * w, y0 = spots.yaka.y * h - b.h * 0.47, side = spots.yaka.side; ropes = [-1, 1].map((s) => { const ax = side ? w + 30 : x0 + s * 40 * u - 8 * u, ay = side ? y0 - (60 - s * 34) * u : -30 * u, len = Math.hypot(ax - x0, ay - y0) * 1.05 + 14; return { len, ax, ay, s, pts: Array.from({ length: M }, (_, i) => { const t = i / (M - 1), k = Math.sin(t * Math.PI) * s * 15 * u; return { x: ax + (x0 - ax) * t + (side ? 0 : k), y: ay + (y0 - ay) * t + (side ? k : 0), ox: null } }) } }) }
    return lamp.listen((pos, t, dt, lit) => {
      const b = lamp.get("yaka"), u = lamp.u
      if (!b || !lamp.size.w) return false
      const key = `${lamp.size.w}|${lamp.size.h}`
      if (key !== size) { size = key; ropes = null }
      const fresh = !ropes
      if (fresh) start(b, u)
      const a = (b.rot * Math.PI) / 180, cx = b.x + Math.sin(a) * b.h * 0.49, cy = b.y - Math.cos(a) * b.h * 0.49, up = (b.lift * 40 + 3) * u
      let live = 0
      ropes.forEach((r, k) => {
        const n = r.pts, seg = Math.max(r.len, Math.hypot(r.ax - cx, r.ay - cy) * 1.002) / (M - 1)
        for (const q of n) { if (q.ox === null) { q.ox = q.x; q.oy = q.y } const vx = (q.x - q.ox) * 0.72, vy = (q.y - q.oy) * 0.72; q.ox = q.x; q.oy = q.y; if (Math.abs(vx) + Math.abs(vy) > 0.03) { q.x += vx; q.y += vy } }
        for (let j = 0; j < 14; j++) {
          n[0].x = r.ax; n[0].y = r.ay; const e = n[M - 1]; e.x = cx + (k ? 3 : -3) * u; e.y = cy
          for (let i = 0; i < M - 1; i++) { const A = n[i], B = n[i + 1], dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy) || 1, f = ((d - seg) / d) * 0.5; if (d < seg && d > seg * 0.82) continue; A.x += dx * f; A.y += dy * f; B.x -= dx * f; B.y -= dy * f }
          for (let i = 1; i < M - 1; i++) { n[i].x += ((n[i - 1].x + n[i + 1].x) / 2 - n[i].x) * 0.045; n[i].y += ((n[i - 1].y + n[i + 1].y) / 2 - n[i].y) * 0.045 }
        }
        for (const q of n) live = Math.max(live, Math.abs(q.x - q.ox) + Math.abs(q.y - q.oy))
        if (live > 0.02 || fresh) lines.filter((l) => +l.dataset.rope === k).forEach((l) => l.setAttribute("d", path(n)))
        if (live > 0.02 || lit || fresh) { casts[k].setAttribute("d", path(n)); const mx = (cx - pos.x) * (up + 4 * u) / (640 * u), my = (cy - pos.y) * (up + 4 * u) / (640 * u); casts[k].setAttribute("transform", `translate(${mx.toFixed(1)} ${my.toFixed(1)})`) }
      })
      return live > 0.06
    })
  }, [lamp]) // eslint-disable-line
  return (
    <svg ref={box} className="sgm-strap" aria-hidden="true">
      <path data-cast="0" /><path data-cast="1" />
      {[0, 1].map((k) => <g key={k}>
        <path data-rope={k} stroke={p.accent} className="sgm-strap-a" /><path data-rope={k} className="sgm-strap-edge" /><path data-rope={k} stroke={p.accent} className="sgm-strap-b" /><path data-rope={k} id={`sgm-ip${k}`} className="sgm-strap-c" />
        <text className="sgm-strap-t" fill={p.onAccent}><textPath href={`#sgm-ip${k}`} startOffset={k ? "14%" : "4%"}>{`${me.companyName}   ·   `.repeat(6)}</textPath></text>
      </g>)}
    </svg>
  )
}
