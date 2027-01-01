// Düz harita: kuşbakışı kâğıt. 3B açılmayan tarayıcıda da bu çizilir. Kıyı: land.json (Natural Earth 110m).
import { flat } from "./geo.js"
import LAND from "./land.json"

/** Tarih çizgisini geçen kıyı öbür yana atlamasın: boylam kesintisiz sürer */
const unwrap = (ring) => { let d = 0; return ring.map(([x, y], i) => { const g = i ? x - ring[i - 1][0] : 0; if (g > 180) d -= 360; else if (g < -180) d += 360; return [x + d, y] }) }
const COAST = LAND.map((ring) => unwrap(ring).map(flat)), mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]

/** Kıyılar bir kez, harita biriminde kurulur; kare yalnız ölçekler */
let SHORE = null
const shore = () => (SHORE ??= COAST.reduce((p, q) => { const s = mid(q[q.length - 1], q[0]); p.moveTo(s[0], s[1]); q.forEach((a, i) => { const m = mid(a, q[(i + 1) % q.length]); p.quadraticCurveTo(a[0], a[1], m[0], m[1]) }); p.closePath(); return p }, new Path2D()))

export function paint(cv, { w, h, v, tone }) {
  const dpr = Math.min(2, devicePixelRatio || 1), c = cv.getContext("2d"), o = v.pt(0, 0)
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr) }
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = tone.deep; c.fillRect(0, 0, w, h)
  c.strokeStyle = tone.grid; c.lineWidth = 1; c.beginPath()
  for (let lon = -180; lon <= 200; lon += 20) { const x = lon * v.k + o.x; c.moveTo(x, 0); c.lineTo(x, h) }
  for (let y = -120; y <= 100; y += 20) { const q = y * v.k + o.y; c.moveTo(0, q); c.lineTo(w, q) }
  c.stroke()
  c.setTransform(dpr * v.k, 0, 0, dpr * v.k, dpr * o.x, dpr * o.y); c.lineJoin = "round"
  const path = shore(), z = Math.sqrt(v.k / 3.2) / v.k
  for (const [width, t] of [[24 * z, tone.s1], [14 * z, tone.s2], [6 * z, tone.s3]]) { c.lineWidth = width; c.strokeStyle = t; c.stroke(path) }
  c.fillStyle = tone.land; c.fill(path); c.lineWidth = 1.1 / v.k; c.strokeStyle = tone.coast; c.stroke(path)
}
