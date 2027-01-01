// Düz harita: kuşbakışı, aynı dört stil. İğneli stillerde her iğne bir nokta; veri olan yer 3B'deki gibi renklenir.
import { COAST } from "./geo.js"
import { glow, mask } from "./relief.js"

/** Altıgen doku: bir döşeme */
function hexes(c, r, tone, gap) {
  const w = Math.sqrt(3) * r, cv = document.createElement("canvas"), q = 2; cv.width = Math.round(w * q); cv.height = Math.round(r * 3 * q)
  const t = cv.getContext("2d"); t.scale(cv.width / w, cv.height / (r * 3)); t.fillStyle = tone
  for (const [x, y] of [[0, 0], [w, 0], [w / 2, r * 1.5], [0, r * 3], [w, r * 3]]) { t.beginPath(); for (let i = 0; i < 6; i++) { const a = ((i + 0.5) / 6) * 6.2832; t[i ? "lineTo" : "moveTo"](x + Math.cos(a) * r * gap, y + Math.sin(a) * r * gap) } t.fill() }
  const p = c.createPattern(cv, "repeat"); p.setTransform(new DOMMatrix().scale(w / cv.width, (r * 3) / cv.height)); return p
}
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))
let SEEN = null // karanın ızgarası bir kez kurulur
/** Noktalar: aynı tondakiler tek seferde boyanır */
function dots(c, { w, h, v, tone, spots }) {
  SEEN ??= { box: [-182, -125, 196, 112] }; SEEN.land ??= mask(SEEN.box, 0.25)
  const gap = 6.4, r = 2.25, [x0, y0, x1, y1] = SEEN.box, base = hex(tone.land[0]), blue = hex(tone.blue), red = hex(tone.red), lots = new Map()
  let row = 0
  for (let sy = 0; sy < h + gap; sy += gap * 0.866, row++) for (let sx = (row % 2) * gap * 0.5; sx < w + gap; sx += gap) {
    const [x, y] = v.ground(sx, sy)
    if (x < x0 || x > x1 || y < y0 || y > y1 || !SEEN.land.at(x, y)) continue
    const [b, d] = glow(x, y, spots, v.k), i = Math.round(b * 8), j = Math.round(d * 8), key = i * 9 + j
    if (!lots.has(key)) lots.set(key, new Path2D())
    const p = lots.get(key), R = r * (1 + Math.max(b, d) * 0.28); p.moveTo(sx + R, sy); p.arc(sx, sy, R, 0, 6.2832)
  }
  for (const [key, p] of lots) { const b = Math.floor(key / 9) / 8, d = (key % 9) / 8; c.fillStyle = `rgb(${base.map((q, i) => { const a = q + (blue[i] - q) * b; return Math.round(a + (red[i] - a) * Math.min(1, d * 1.3)) }).join()})`; c.fill(p) }
}

export function paint(cv, { w, h, v, kind, tone, spots }) {
  const dpr = Math.min(2, devicePixelRatio || 1), c = cv.getContext("2d")
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr) }
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = tone.deep; c.fillRect(0, 0, w, h)
  c.strokeStyle = tone.grid; c.lineWidth = 1
  for (let lon = -180; lon <= 200; lon += 20) { const x = Math.round(v.pt(lon, 0).x) + 0.5; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke() }
  for (let y = -120; y <= 100; y += 20) { const q = Math.round(v.pt(0, y).y) + 0.5; c.beginPath(); c.moveTo(0, q); c.lineTo(w, q); c.stroke() }
  if (kind === "igne") return dots(c, { w, h, v, tone, spots })
  const path = new Path2D()
  for (const ring of COAST) {
    const q = ring.map(([x, y]) => { const e = v.pt(x, y); return [e.x, e.y] }), mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], s = mid(q[q.length - 1], q[0])
    path.moveTo(s[0], s[1]); q.forEach((p, i) => { const m = mid(p, q[(i + 1) % q.length]); path.quadraticCurveTo(p[0], p[1], m[0], m[1]) }); path.closePath()
  }
  c.lineJoin = "round"; const z = Math.sqrt(v.k / 3.2)
  for (const [width, t] of [[24 * z, tone.s1], [14 * z, tone.s2], [6 * z, tone.s3]]) { c.lineWidth = width; c.strokeStyle = t; c.stroke(path) }
  if (kind === "tas") { c.fillStyle = tone.cliff; c.fill(path); c.fillStyle = hexes(c, 4.6, tone.land[1], 0.88); c.fill(path); return undefined }
  c.fillStyle = tone.land[0]; c.fill(path); c.lineWidth = 1.1; c.strokeStyle = tone.coast; c.stroke(path)
  return undefined
}
