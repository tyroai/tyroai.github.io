// Hedef tahtası: sarılmış hasır, merkezde küre. Yatay: hep fazla mı hep eksik mi (düzelir). Dikey: dağınıklık (düzelmez), iyileşiyorsa yukarı.
import { clamp } from "@tyro/ui"
import { alpha, light2d, smooth } from "../ufuk/paint.js"

export const EDGE = 0.17
const bow = (e) => Math.min(1, e / EDGE) ** 0.78
/** Atışın tahtadaki yeri (birim daire). Mutlak hata yarıçaptır; yatay payı yanlılık, kalanı dağınıklık */
export function spotOf({ isabet, sapma, up }) {
  const e = Math.max(1e-4, 1 - isabet), x = clamp(sapma, -e, e), y = Math.sqrt(Math.max(0, e * e - x * x)), r = bow(e)
  return [(x / e) * r, ((up ? -1 : 1) * y * r) / e]
}
export const radiusOf = (e) => bow(e)
/** Yatay yer → istenen sapma (ok elle çekilirken) */
export const biasAt = (u) => Math.sign(u) * EDGE * Math.min(1, Math.abs(u)) ** (1 / 0.78)
/** Seri iyileşiyor mu: yeni üç sınav eski üçten iyi */
export const rising = (s) => s[0] + s[1] + s[2] >= s[3] + s[4] + s[5]
/** Oklar üst üste binmesin: küçük itme, en çok birkaç piksel */
export function settle(list, R, min = 15) {
  const a = list.map((q) => ({ ...q, px: q.u[0] * R, py: q.u[1] * R }))
  for (let r = 0; r < 24; r++) for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) { const dx = a[j].px - a[i].px, dy = a[j].py - a[i].py, d = Math.hypot(dx, dy) || 1, k = (min - d) / 2; if (k > 0) { const ax = (dx / d) * k * 0.6, ay = (dy / d) * k * 0.6; a[i].px -= ax; a[i].py -= ay; a[j].px += ax; a[j].py += ay } }
  return a
}
const rad = (g, x, y, r0, r1, list) => { const q = g.createRadialGradient(x, y, r0, x, y, r1); for (const [t, c] of list) q.addColorStop(clamp(t, 0, 1), c); return q }
/** Okun boyu */
export const lengthOf = (R) => R * 0.31 + 8
const TAU = Math.PI * 2, disc = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU) }

/** Tahta: kalın hasır daire. Halkalar %2, %5, %10, %15 hata */
export function paintBoard({ g, w, h, cx, cy, R, dark, c, reveal }) {
  // Masaya düşen gölge ve tahtanın kalınlığı
  g.save(); g.shadowColor = dark ? "rgba(0,0,0,.85)" : "rgba(30,20,8,.34)"; g.shadowBlur = R * 0.2; g.shadowOffsetX = R * 0.08; g.shadowOffsetY = R * 0.1; g.fillStyle = dark ? "#16151a" : "#d9cfc0"; disc(g, cx + 3, cy + 5, R * 1.075); g.fill(); g.restore()
  g.fillStyle = dark ? "#26242b" : "#c9bba6"; disc(g, cx + 4, cy + 7, R * 1.07); g.fill()
  const face = dark ? g.createRadialGradient(cx, cy, 0, cx, cy, R * 1.07) : g.createLinearGradient(cx - R, cy - R, cx + R, cy + R); for (const [t, q] of dark ? [[0, "#5a4426"], [0.3, "#372c20"], [0.62, "#211d1d"], [1, "#151419"]] : [[0, "#fffdf8"], [0.5, "#f6efe2"], [1, "#e6dac6"]]) face.addColorStop(t, q)
  g.fillStyle = face; disc(g, cx, cy, R * 1.07); g.fill()
  // Halkalar: dıştan içe koyulaşır, boya hasıra sinmiş gibi
  const tone = dark ? [255, 255, 255] : [30, 22, 12]
  for (const [e, a] of [[0.15, 0.03], [0.1, 0.045], [0.05, 0.06], [0.02, 0.08]]) { g.fillStyle = `rgba(${tone},${a})`; disc(g, cx, cy, radiusOf(e) * R); g.fill() }
  // Hasır: sarmal yivler ve çapraz dikişler
  g.save(); disc(g, cx, cy, R * 1.07); g.clip()
  for (let r = 7; r < R * 1.07; r += 4.6) { g.lineWidth = 1; g.strokeStyle = dark ? "rgba(0,0,0,.22)" : "rgba(112,84,44,.1)"; disc(g, cx, cy, r); g.stroke(); g.strokeStyle = dark ? `rgba(255,206,132,${0.02 + 0.2 * (1 - r / (R * 1.07)) ** 1.6})` : "rgba(255,255,255,.75)"; disc(g, cx + (dark ? 0 : 0.8), cy + (dark ? 0 : 0.9), r + 1.3); g.stroke() }
  g.strokeStyle = dark ? "rgba(0,0,0,.1)" : "rgba(112,84,44,.045)"; g.beginPath()
  for (let r = 7, k = 0; r < R * 1.07; r += 4.6, k++) { const n = Math.max(8, Math.round((TAU * r) / 21)); for (let i = 0; i < n; i++) { const a = ((i + (k % 2) / 2) / n) * TAU, a2 = a + 3.2 / r; g.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); g.lineTo(cx + Math.cos(a2) * (r + 4.6), cy + Math.sin(a2) * (r + 4.6)) } } g.stroke(); g.restore()
  for (const e of [0.02, 0.05, 0.1, 0.15]) { g.strokeStyle = `rgba(${tone},${dark ? 0.24 : 0.3})`; g.lineWidth = e === 0.05 ? 1.6 : 1; disc(g, cx, cy, radiusOf(e) * R); g.stroke() }
  g.strokeStyle = dark ? "rgba(255,255,255,.16)" : "rgba(255,255,255,.95)"; g.lineWidth = 1.5; g.beginPath(); g.arc(cx, cy, R * 1.063, Math.PI * 0.95, Math.PI * 1.6); g.stroke()
  // Merkezden yayılan ışık: gerçek buradadır
  g.drawImage(light2d(w, h, (q) => { q.fillStyle = rad(q, cx, cy, 4, R * 0.95, [[0, alpha(c.hi, dark ? 0.62 : 0.95)], [0.24, alpha(c.hi, dark ? 0.27 : 0.5)], [0.6, alpha(c.hi, dark ? 0.08 : 0.12)], [1, alpha(c.hi, 0)]]); disc(q, cx, cy, R * 1.07); q.fill() }), 0, 0, w, h)
  g.save(); g.globalAlpha = reveal; g.font = `480 10.5px ${c.font}`; g.textAlign = "center"; g.fillStyle = dark ? "rgba(255,255,255,.5)" : "rgba(50,36,16,.6)"
  for (const e of [0.05, 0.1, 0.15]) g.fillText(`%${Math.round(e * 100)}`, cx + Math.cos(-0.785) * radiusOf(e) * R, cy + Math.sin(-0.785) * radiusOf(e) * R + 3)
  g.restore()
}
/** Ok: saplandığı yerden okçuya doğru kısalarak uzanan gövde, gölgesi tahtada. p: uçuş 0…1, size: kalınlık (satış), tone: tüy rengi */
export function paintArrow({ g, R, cx, cy, dark, c }, { x, y, p = 1, size = 1, tone, on, dim, lean }) {
  const q = smooth(p), far = 1 - q, L = lengthOf(R) * (0.78 + 0.22 * size), dx = -0.42 * L + lean * 7, dy = -0.72 * L, ox = far * -R * 0.8, oy = far * -R * 1.37, k = 1 + far * 1.1, X = x + ox, Y = y + oy, tx = X + dx * k, ty = Y + dy * k, t = (2.5 + 1.7 * size) * k * (R < 190 ? 0.72 : 1)
  g.save(); g.globalAlpha = (dim ? 0.22 : 1) * Math.min(1, p * 5); g.lineCap = "round"
  // Gölge: gündüz ışık sol üstten; gece tek ışık merkezdeki küre, gölgeler ondan kaçar
  const ray = Math.hypot(x - cx, y - cy) || 1, reach = L * (0.5 + 0.55 * Math.min(1, ray / R)), sx = dark ? ((x - cx) / ray) * reach : L * 0.66, sy = dark ? ((y - cy) / ray) * reach : L * 0.4
  g.save(); if (dark) { disc(g, cx, cy, R * 1.07); g.clip() } g.filter = `blur(${1.6 + far * 9}px)`; g.strokeStyle = dark ? "rgba(0,0,0,.72)" : "rgba(52,34,10,.36)"; g.lineWidth = t * 1.15; g.beginPath(); g.moveTo(x + far * 40, y + far * 60); g.lineTo(x + sx + far * 40, y + sy + far * 60); g.stroke(); g.restore()
  if (on) { g.fillStyle = rad(g, x, y, 1, 26, [[0, alpha(c.hi, 0.95)], [1, alpha(c.hi, 0)]]); disc(g, x, y, 26); g.fill() }
  g.fillStyle = dark ? "rgba(0,0,0,.8)" : "rgba(40,26,8,.55)"; g.beginPath(); g.ellipse(x + 0.6, y + 0.8, t * 0.95, t * 0.7, 0, 0, TAU); g.globalAlpha *= q; g.fill(); g.globalAlpha = (dim ? 0.22 : 1) * Math.min(1, p * 5)
  const nx = -dy / L, ny = dx / L, body = g.createLinearGradient(X + nx * -t, Y + ny * -t, X + nx * t, Y + ny * t), A = dark ? ["#f6f6fa", "#b4b4c0", "#62626e"] : ["#5a5a68", "#1c1c24", "#000"]; body.addColorStop(0.25, A[0]); body.addColorStop(0.5, A[1]); body.addColorStop(0.78, A[2])
  g.fillStyle = body; g.beginPath(); g.moveTo(X + nx * t * 0.32, Y + ny * t * 0.32); g.lineTo(tx + nx * t * 0.62, ty + ny * t * 0.62); g.lineTo(tx - nx * t * 0.62, ty - ny * t * 0.62); g.lineTo(X - nx * t * 0.32, Y - ny * t * 0.32); g.fill()
  // Tüyler: iki yana açılan kanat ve ortadaki
  const ux = dx / L, uy = dy / L, F = L * 0.42 * k, W = (6.6 + 3.6 * size) * k * (R < 190 ? 0.72 : 1), bx = tx - ux * F, by = ty - uy * F
  const vane = (s, shade) => { g.fillStyle = shade; g.beginPath(); g.moveTo(bx, by); g.quadraticCurveTo(bx + nx * s * W * 0.95 + ux * F * 0.2, by + ny * s * W * 0.95 + uy * F * 0.2, bx + nx * s * W + ux * F * 0.55, by + ny * s * W + uy * F * 0.55); g.lineTo(tx + nx * s * W * 0.8 + ux * F * 0.22, ty + ny * s * W * 0.8 + uy * F * 0.22); g.lineTo(tx, ty); g.closePath(); g.fill() }
  vane(1, tone[1]); vane(-1, tone[0]); g.strokeStyle = dark && !tone[3] ? "rgba(0,0,0,.45)" : "rgba(255,255,255,.55)"; g.lineWidth = 0.9 * k; g.beginPath(); g.moveTo(bx, by); g.lineTo(tx, ty); g.stroke()
  g.fillStyle = tone[2]; disc(g, tx, ty, t * 0.78); g.fill(); g.restore()
  return [tx, ty]
}
/** Düzeltmenin yolu: oktan yeni yerine ince ışık izi */
export function paintPath({ g, dark, c }, a, b, k = 1) {
  const gr = g.createLinearGradient(a[0], a[1], b[0], b[1]); gr.addColorStop(0, alpha(c.light, 0.1)); gr.addColorStop(1, c.light)
  g.save(); g.globalAlpha = k; g.strokeStyle = gr; g.lineWidth = 1.6; g.setLineDash([2, 4]); g.lineCap = "round"; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); g.setLineDash([])
  g.strokeStyle = c.light; g.lineWidth = 1.6; g.fillStyle = alpha(c.hi, dark ? 0.35 : 0.6); disc(g, b[0], b[1], 6); g.fill(); g.stroke(); g.restore()
}
/** Altı sınavın delikleri: okun geçmiş atışları */
export function paintHoles({ g, dark, c }, list, now) {
  g.save(); list.forEach(([x, y], i) => { g.globalAlpha = now == null || now === i ? 1 : 0.4; g.fillStyle = dark ? "#000" : "rgba(46,30,8,.8)"; disc(g, x, y, 2.9); g.fill(); g.strokeStyle = alpha(c.light, 0.95); g.lineWidth = 1.3; disc(g, x, y, 4.6); g.stroke() }); g.restore()
}
