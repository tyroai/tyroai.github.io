// Düz harita: kuşbakışı, aynı üç stil. Atlas lekelerle, Kabartma kıyıdan içeri açılan kuşaklarla, Gece altıgen dokuyla boyanır.
import { blobAt, field, region, SPOTS } from "./fields.js"
import { COAST } from "./geo.js"

/** Lekelerin yolu, harita biriminde; bir kez kurulur */
let LAID = null
const spots = () => (LAID ??= [1, 2, 3].map((k) => { const d = []; region(field([-182, -125, 196, 112], 0.8, (x, y) => blobAt(SPOTS[k], x, y)), 0.5, (q) => d.push(`M${q.map((p) => `${p[0].toFixed(2)} ${p[1].toFixed(2)}`).join("L")}Z`)); return [k, new Path2D(d.join(""))] }))

/** Altıgen doku: bir döşeme, harita birimine göre ölçeklenir */
function hexes(c, r, tone, gap) {
  const w = Math.sqrt(3) * r, cv = document.createElement("canvas"), q = 2; cv.width = Math.round(w * q); cv.height = Math.round(r * 3 * q)
  const t = cv.getContext("2d"); t.scale(cv.width / w, cv.height / (r * 3)); t.fillStyle = tone
  for (const [x, y] of [[0, 0], [w, 0], [w / 2, r * 1.5], [0, r * 3], [w, r * 3]]) { t.beginPath(); for (let i = 0; i < 6; i++) { const a = ((i + 0.5) / 6) * 6.2832; t[i ? "lineTo" : "moveTo"](x + Math.cos(a) * r * gap, y + Math.sin(a) * r * gap) } t.fill() }
  const p = c.createPattern(cv, "repeat"); p.setTransform(new DOMMatrix().scale(w / cv.width, (r * 3) / cv.height)); return p
}

/** Kıyı ve sığlık: köşeler yumuşar, kara kâğıttan kesilmiş gibi durur */
export function paint(cv, { w, h, v, kind, tone }) {
  const dpr = Math.min(2, devicePixelRatio || 1), c = cv.getContext("2d"), path = new Path2D()
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr) }
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = tone.deep; c.fillRect(0, 0, w, h)
  for (const ring of COAST) {
    const q = ring.map(([x, y]) => { const e = v.pt(x, y); return [e.x, e.y] }), mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], s = mid(q[q.length - 1], q[0])
    path.moveTo(s[0], s[1]); q.forEach((p, i) => { const m = mid(p, q[(i + 1) % q.length]); path.quadraticCurveTo(p[0], p[1], m[0], m[1]) }); path.closePath()
  }
  c.strokeStyle = tone.grid; c.lineWidth = 1
  for (let lon = -180; lon <= 200; lon += 20) { const x = Math.round(v.pt(lon, 0).x) + 0.5; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke() }
  for (let y = -120; y <= 100; y += 20) { const q = Math.round(v.pt(0, y).y) + 0.5; c.beginPath(); c.moveTo(0, q); c.lineTo(w, q); c.stroke() }
  c.lineJoin = "round"; const z = Math.sqrt(v.k / 3.2)
  for (const [width, t] of [[24 * z, tone.s1], [14 * z, tone.s2], [6 * z, tone.s3]]) { c.lineWidth = width; c.strokeStyle = t; c.stroke(path) }
  c.save(); c.clip(path)
  const fill = (t) => { c.fillStyle = t; c.fillRect(0, 0, w, h) }
  if (kind === "kat") { fill(tone.land[3]); for (const [width, i] of [[46 * z, 2], [26 * z, 1], [11 * z, 0]]) { c.lineWidth = width; c.strokeStyle = tone.land[i]; c.stroke(path) } }
  else if (kind === "tas") { fill(tone.cliff); fill(hexes(c, 4.6, tone.land[1], 0.88)) }
  else {
    fill(tone.land[0])
    const o = v.pt(0, 0); c.save(); c.transform(v.k, 0, 0, v.k, o.x, o.y); for (const [k, p] of spots()) { c.fillStyle = tone.land[k]; c.fill(p) } c.restore()
  }
  c.restore()
  if (kind !== "tas") { c.lineWidth = 1.1; c.strokeStyle = tone.coast; c.stroke(path) }
}
