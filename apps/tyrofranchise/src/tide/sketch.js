// Suyun üstündeki ince çizim: abonelik incileri, öbeğin çevresindeki ağ, elle atılan ağ, kurtarılan damlalar, seçili gün.
import { along, dye, warp } from "./field.js"

/** Abonelik → ekrandaki yer. geo: { now, pd, top, low, bot, face, phone } */
export function place(r, shore, geo) {
  const y = geo.top + (geo.low - geo.top) * along(r, shore), x0 = geo.now + geo.pd * r.due, x = x0 - geo.pd * warp(x0, y)
  return geo.phone ? [y, x] : [x, y]
}
const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
/** Noktaların çevresinden geçen yumuşak ağ (dışbükey örtü + pay) */
export function net(pts, pad = 13) {
  const ring = pts.flatMap(([x, y]) => Array.from({ length: 8 }, (_, i) => [x + pad * Math.cos((i * Math.PI) / 4), y + pad * Math.sin((i * Math.PI) / 4)])).sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const half = (list) => { const h = []; for (const p of list) { while (h.length > 1 && cross(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop(); h.push(p) } h.pop(); return h }
  const h = [...half(ring), ...half([...ring].reverse())], path = new Path2D(), n = h.length
  if (n < 3) return path
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
  path.moveTo(...mid(h[n - 1], h[0])); h.forEach((p, i) => path.quadraticCurveTo(...p, ...mid(p, h[(i + 1) % n]))); path.closePath()
  return path
}

/** s: { w, h, dpr, geo, shore, items, at: Map(id → [x,y]), threshold, picked, hover, lasso, drops, color, dark, flood, day } */
export function sketch(cv, s) {
  const W = Math.round(s.w * s.dpr), H = Math.round(s.h * s.dpr), g = cv.getContext("2d")
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H }
  g.setTransform(s.dpr, 0, 0, s.dpr, 0, 0); g.clearRect(0, 0, s.w, s.h)
  const { color: c, geo } = s, any = s.picked.size > 0, big = Math.min(1.7, 0.72 + geo.pd / 60)
  // Seçili gün: dalga boyunca ince ışık
  if (s.day != null) {
    const pts = []
    for (let y = geo.top - 18; y <= geo.face; y += 8) { const yy = Math.min(y, geo.bot), x0 = geo.now + geo.pd * s.day, x = x0 - geo.pd * warp(x0, yy); pts.push(geo.phone ? [y, x] : [x, y]) }
    g.save(); g.strokeStyle = c.core; g.globalAlpha = 0.75; g.lineWidth = 1.25; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.stroke(); g.restore()
  }
  // İnciler: her biri bir abonelik
  g.save(); g.globalAlpha = s.flood
  for (const r of s.items) {
    const p = s.at.get(r.id); if (!p || p[0] < -8 || p[0] > s.w + 8 || p[1] < -8 || p[1] > s.h + 8) continue
    const lost = r.state === "kacti", on = s.picked.has(r.id), dim = (any && !on) || (!lost && r.risk < s.threshold), hot = dye(r.risk), rad = (0.7 + 1.5 * Math.sqrt(r.amount / 10400) * (0.6 + 0.4 * hot)) * big * (on ? 1.35 : 1)
    g.globalAlpha = s.flood * (dim ? 0.2 : lost ? (on ? 1 : 0.4) : on ? 1 : (s.dark ? 0.38 : 0.62) + 0.38 * hot)
    if (lost) { g.strokeStyle = on ? c.core : c.ink3; g.lineWidth = on ? 1.6 : 1; g.beginPath(); g.arc(p[0], p[1], rad, 0, 7); g.stroke(); continue }
    if (!dim) { g.fillStyle = s.dark ? "rgba(0,0,0,.5)" : "rgba(40,10,26,.26)"; g.beginPath(); g.arc(p[0] + 0.8, p[1] + 1.3, rad + 0.5, 0, 7); g.fill() }
    g.fillStyle = on ? c.core : s.dark ? "#f6ecf1" : "#fff"; g.beginPath(); g.arc(p[0], p[1], rad, 0, 7); g.fill()
    if (on) { g.strokeStyle = c.paper; g.lineWidth = 1.2; g.stroke() }
    if (r.reminded && !dim) { g.strokeStyle = on ? c.core : c.ink; g.globalAlpha *= 0.7; g.lineWidth = 0.9; g.beginPath(); g.arc(p[0], p[1], rad + 2.4, -2.4, 0.4); g.stroke() }
  }
  g.restore()
  // Ağ: üstüne gelinen öbek ve seçili öbekler
  const rope = (path, strong) => { g.save(); if (strong) { g.shadowColor = c.hi; g.shadowBlur = 12 } g.strokeStyle = strong ? c.core : c.ink; g.globalAlpha = strong ? 0.95 : 0.6; g.lineWidth = strong ? 1.5 : 1.1; g.stroke(path); g.restore() }
  if (s.hover) rope(net(s.hover.items.map((r) => s.at.get(r.id)).filter(Boolean)), false)
  for (const sw of s.nets) rope(net(sw.map((r) => s.at.get(r.id)).filter(Boolean), 15), true)
  // Elle atılan ağ: ip ve şamandıralar
  if (s.lasso?.length > 1) {
    g.save(); g.lineJoin = g.lineCap = "round"; g.beginPath(); s.lasso.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.fillStyle = c.wash; g.fill()
    g.strokeStyle = c.core; g.lineWidth = 1.5; g.stroke(); g.setLineDash([3, 5]); g.globalAlpha = 0.6; g.beginPath(); g.moveTo(...s.lasso[s.lasso.length - 1]); g.lineTo(...s.lasso[0]); g.stroke(); g.setLineDash([]); g.globalAlpha = 1
    let run = 0
    s.lasso.forEach((p, i) => { if (i) run += Math.hypot(p[0] - s.lasso[i - 1][0], p[1] - s.lasso[i - 1][1]); if (i && run < 24) return; run = 0; g.fillStyle = c.paper; g.beginPath(); g.arc(p[0], p[1], 2.6, 0, 7); g.fill(); g.strokeStyle = c.core; g.lineWidth = 1.3; g.stroke() })
    g.restore()
  }
  // Kurtarılan damlalar rakama uçar
  for (const d of s.drops) {
    const t = Math.min(1, Math.max(0, d.t)), e = t * t * (3 - 2 * t), q = 1 - e
    if (d.t <= 0 || t >= 1) continue
    const x = q * q * d.x + 2 * q * e * d.cx + e * e * d.tx, y = q * q * d.y + 2 * q * e * d.cy + e * e * d.ty, r = d.r * (1 - 0.45 * e)
    const k = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r); k.addColorStop(0, "#fff"); k.addColorStop(0.35, c.hi); k.addColorStop(1, c.light)
    g.save(); g.shadowColor = c.hi; g.shadowBlur = 10; g.fillStyle = k; g.globalAlpha = Math.min(1, (1 - t) * 6); g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.restore()
  }
}
