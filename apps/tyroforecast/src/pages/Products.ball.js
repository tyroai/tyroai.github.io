// Tuvaldeki küre: kitin küresiyle aynı cam; sırtların arasına girebilsin, çukura düşebilsin diye tuvale çizilir.
import { alpha } from "../ufuk/paint.js"

const rgb = new Map()
const read = (s) => { if (!rgb.has(s)) { if (s.startsWith("#")) { const n = parseInt(s.slice(1), 16); rgb.set(s, [n >> 16, (n >> 8) & 255, n & 255]) } else rgb.set(s, s.match(/[\d.]+/g).slice(0, 3).map(Number)) } return rgb.get(s) }
/** İki rengi karıştırır: t 0 → a, 1 → b */
export const blend = (a, b, t) => { const p = read(a), q = read(b); return `rgb(${p.map((v, i) => Math.round(v + (q[i] - v) * t)).join(",")})` }

const disc = (g, x, y, r) => { g.beginPath(); g.arc(x, y, Math.max(0.1, r), 0, 7) }
/** o: { x, y, r }; look: gözlerin baktığı yön (−1…1) */
export function ball(g, { x, y, r }, c, look = { x: 0, y: 0 }) {
  const grad = (cx, cy, R, list) => { const q = g.createRadialGradient(cx, cy, 0, cx, cy, R); for (const [t, s] of list) q.addColorStop(t, s); return q }
  g.save()
  g.fillStyle = grad(x + r * 0.16, y + r * 0.98, r * 1.05, [[0, "rgba(0,0,0,.34)"], [1, "rgba(0,0,0,0)"]]); g.save(); g.translate(0, (y + r * 0.98) * 0.78); g.scale(1, 0.22); disc(g, x + r * 0.16, y + r * 0.98, r * 1.05); g.fill(); g.restore()
  g.fillStyle = grad(x - r * 0.34, y - r * 0.46, r * 1.72, [[0, "#5d5d6b"], [0.24, "#292932"], [0.6, "#0f0f14"], [1, "#020203"]]); disc(g, x, y, r); g.fill(); g.clip()
  g.fillStyle = grad(x + r * 0.24, y + r * 0.96, r * 1.1, [[0, alpha(c.hi, 0.85)], [0.5, alpha(c.light, 0.28)], [1, alpha(c.light, 0)]]); g.fillRect(x - r, y - r, r * 2, r * 2)
  g.fillStyle = grad(x - r * 0.36, y - r * 0.56, r * 0.5, [[0, "rgba(255,255,255,.5)"], [1, "rgba(255,255,255,0)"]]); g.fillRect(x - r, y - r, r * 2, r * 2)
  g.restore()
  g.save(); const rim = g.createLinearGradient(x - r, y - r, x + r, y + r); rim.addColorStop(0, "rgba(255,255,255,.8)"); rim.addColorStop(0.35, alpha(c.hi, 0.45)); rim.addColorStop(1, alpha(c.hi, 0.95)); g.strokeStyle = rim; g.lineWidth = Math.max(0.7, r * 0.05); disc(g, x, y, r - 0.4); g.stroke()
  g.fillStyle = "#fff"; for (const s of [-1, 1]) { disc(g, x + s * r * 0.24 + look.x * r * 0.14, y + r * 0.06 + look.y * r * 0.1, r * 0.105); g.fill() }
  g.restore()
}
