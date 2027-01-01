// Tezgâhın arkası: zaman çizgileri, kürenin ışığı, afişten taşan tıklama ışığı. x: (gün, çapraz) → ekran noktası
import { curve } from "@tyro/ui"
import { pal } from "../brand/index.js"
import { months } from "./Campaign.model.js"
import { alpha } from "./Team.paint.js"

let spare
/** s: { w, h, vert, X(gün), a, b, c0, c1 (kumaş), k1 (ışığın ulaştığı uç), spills:[{ id, palette, pts:[{d,v}] }], top, on, grow } */
export function paintBack(c, s, dark) {
  const { w, h, vert, X, a, b, c0, c1, k1, spills, top, on, grow } = s, dpr = Math.min(2, devicePixelRatio || 1), W = Math.round(w * dpr), H = Math.round(h * dpr)
  if (c.width !== W || c.height !== H) { c.width = W; c.height = H }
  const g = c.getContext("2d"), css = getComputedStyle(c), v = (n) => css.getPropertyValue(n).trim(), hi = v("--ty-light-hi"), P = (t, q) => (vert ? [q, t] : [t, q])
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h)
  const now = X(0), end = vert ? h : w, seg = (t0, q0, t1, q1) => { g.beginPath(); g.moveTo(...P(t0, q0)); g.lineTo(...P(t1, q1)); g.stroke() }, rect = (t0, q0, t1, q1) => { const [x0, y0] = P(t0, q0), [x1, y1] = P(t1, q1); g.fillRect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0)) }
  // Kürenin ışığı geleceğe düşer
  const o = P(now, c1), R = Math.max(320, (end - now) * 1.05), pool = g.createRadialGradient(...o, 6, ...o, R)
  pool.addColorStop(0, alpha(hi, dark ? 0.44 : 0.62)); pool.addColorStop(0.28, alpha(hi, dark ? 0.17 : 0.26)); pool.addColorStop(1, alpha(hi, dark ? 0.02 : 0.05))
  // Işık yalnız kumaşın boyunda: dışına yumuşayarak söner
  spare ??= document.createElement("canvas"); const q = spare.getContext("2d"), k = 0.5; spare.width = Math.max(1, Math.round(w * k)); spare.height = Math.max(1, Math.round(h * k)); q.setTransform(k, 0, 0, k, 0, 0)
  const [cx, cy] = P(now, 0), [ex, ey] = P(end, vert ? w : h), edge = (z) => Math.min(1, Math.max(0, z / (vert ? w : h))), fade = q.createLinearGradient(0, 0, vert ? w : 0, vert ? 0 : h)
  fade.addColorStop(edge(c0 - 90), "rgba(0,0,0,0)"); fade.addColorStop(edge(c0 + 20), "#000"); fade.addColorStop(edge(k1 - 40), "#000"); fade.addColorStop(edge(k1 + 46), "rgba(0,0,0,0)")
  q.fillStyle = pool; q.fillRect(cx, cy, ex - cx, ey - cy); q.globalCompositeOperation = "destination-in"; q.fillStyle = fade; q.fillRect(0, 0, w, h); g.drawImage(spare, 0, 0, w, h)
  const halo = g.createRadialGradient(...o, 4, ...o, 130); halo.addColorStop(0, alpha(hi, dark ? 0.5 : 0.62)); halo.addColorStop(1, alpha(hi, 0)); g.fillStyle = halo; g.fillRect(o[0] - 130, o[1] - 130, 260, 260)
  // Ay çizgileri
  g.lineWidth = 1; g.strokeStyle = v("--ty-line")
  for (const m of months(a, b)) { const t = Math.round(X(m.k)) + 0.5; seg(t, c0 - 8, t, k1 + 4) }
  // Taşan ışık: her afişin altından tıklaması kadar
  if (top) for (const q of [...spills].sort((x, y) => (x.id === on) - (y.id === on))) {
    if (q.pts.length < 2) continue
    const p = pal(q.palette, dark), dim = on && on !== q.id, D = (x) => c1 + 5 + (x.v / top) * (k1 - c1 - 12) * grow, line = q.pts.map((x) => [X(x.d + 0.5), D(x)])
    line.unshift([X(q.pts[0].d), c1 + 5]); line.push([X(q.pts[q.pts.length - 1].d + 1), c1 + 5])
    // Eğri zaman boyunca kurulur, dikeyde eksenler yer değiştirir
    const d = curve(line), path = new Path2D(d), m = new DOMMatrix(vert ? [0, 1, 1, 0, 0, 0] : [1, 0, 0, 1, 0, 0]), shape = new Path2D(); shape.addPath(path, m)
    const f = g.createLinearGradient(...P(0, c1), ...P(0, k1)); f.addColorStop(0, alpha(p.accent, dark ? 0.72 : 0.62)); f.addColorStop(1, alpha(p.accent, 0.06))
    g.save(); g.globalAlpha = dim ? 0.22 : 1; if (dark) g.globalCompositeOperation = "lighter"; g.fillStyle = f; g.fill(shape); g.globalCompositeOperation = "source-over"
    const l2 = new Path2D(); l2.addPath(new Path2D(curve(line.slice(1, -1))), m); g.strokeStyle = p.accent; g.lineWidth = 1.75; g.lineCap = "round"; g.shadowColor = alpha(p.accent, 0.5); g.shadowBlur = 8; g.stroke(l2); g.restore()
  }
  g.strokeStyle = v("--ty-line-2"); seg(X(a), c1 + 5.5, X(b), c1 + 5.5)
}
/** Kopmayan iplikler: biten afişin rengiyle, yeni afişin üstünden geçip geleceğe saçılır */
export function paintLoose(c, s, dark) {
  const { w, h, vert, X, c0, row, loose, at } = s, dpr = Math.min(2, devicePixelRatio || 1), W = Math.round(w * dpr), H = Math.round(h * dpr)
  if (c.width !== W || c.height !== H) { c.width = W; c.height = H }
  const g = c.getContext("2d"); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h)
  const M = (t, q) => (vert ? g.moveTo(q, t) : g.moveTo(t, q)), L = (t, q) => (vert ? g.lineTo(q, t) : g.lineTo(t, q))
  for (const l of loose) {
    const p = pal(l.palette, dark), t0 = X(l.endDay + 1) - 2, t1 = Math.max(t0 + 90, X(0) + 74)
    l.people.forEach((id, j) => {
      const q = c0 + (at.get(id) + 0.5) * row, len = t1 - (j * 37) % 34, y = (t) => { const u = (t - t0) / (len - t0); return q + Math.sin(u * 5 + j * 1.7) * u * u * 9 + u * u * u * (vert ? 5 : 12) }
      const f = vert ? g.createLinearGradient(0, t0, 0, len) : g.createLinearGradient(t0, 0, len, 0); f.addColorStop(0, p.accent); f.addColorStop(0.7, p.accent); f.addColorStop(1, alpha(p.accent, 0))
      g.save(); g.lineWidth = Math.max(2, row * 0.62); g.lineCap = "round"; g.strokeStyle = f; g.shadowColor = "rgba(20,8,4,.42)"; g.shadowBlur = 4; g.shadowOffsetX = dpr; g.shadowOffsetY = 3 * dpr
      g.beginPath(); M(t0, y(t0)); for (let t = t0; t <= len; t += 5) L(t, y(t)); g.stroke(); g.restore()
    })
  }
}
