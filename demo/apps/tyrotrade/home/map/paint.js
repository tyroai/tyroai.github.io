// Düz harita: kuşbakışı kâğıt. 3B açılmayan tarayıcıda da bu çizilir. Kıyı: land.json (Natural Earth 110m).
import { flat } from "./geo.js"
import LAND from "./land.json"

/** Tarih çizgisini geçen kıyı öbür yana atlamasın: boylam kesintisiz sürer */
const unwrap = (ring) => { let d = 0; return ring.map(([x, y], i) => { const g = i ? x - ring[i - 1][0] : 0; if (g > 180) d -= 360; else if (g < -180) d += 360; return [x + d, y] }) }
const COAST = LAND.map((ring) => unwrap(ring).map(flat)), mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]

export function paint(cv, { w, h, v, tone }) {
  const dpr = Math.min(2, devicePixelRatio || 1), c = cv.getContext("2d")
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr) }
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = tone.deep; c.fillRect(0, 0, w, h)
  c.strokeStyle = tone.grid; c.lineWidth = 1
  for (let lon = -180; lon <= 200; lon += 20) { const x = Math.round(v.pt(lon, 0).x) + 0.5; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke() }
  for (let y = -120; y <= 100; y += 20) { const q = Math.round(v.pt(0, y).y) + 0.5; c.beginPath(); c.moveTo(0, q); c.lineTo(w, q); c.stroke() }
  const path = new Path2D()
  for (const ring of COAST) {
    const q = ring.map(([x, y]) => { const e = v.pt(x, y); return [e.x, e.y] }), s = mid(q[q.length - 1], q[0])
    path.moveTo(s[0], s[1]); q.forEach((p, i) => { const m = mid(p, q[(i + 1) % q.length]); path.quadraticCurveTo(p[0], p[1], m[0], m[1]) }); path.closePath()
  }
  c.lineJoin = "round"; const z = Math.sqrt(v.k / 3.2)
  for (const [width, t] of [[24 * z, tone.s1], [14 * z, tone.s2], [6 * z, tone.s3]]) { c.lineWidth = width; c.strokeStyle = t; c.stroke(path) }
  c.fillStyle = tone.land; c.fill(path); c.lineWidth = 1.1; c.strokeStyle = tone.coast; c.stroke(path)
}
