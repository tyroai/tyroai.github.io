// İpliğin biçimi: bir atama birkaç telden oluşur, tel haftadan haftaya bükülür. Yollar burada kurulur.
import { FIRST, NOW, WEEKS, at } from "../state/index.js"
import { hash } from "@tyro/ui"

const seeds = new Map()
const seed = (k) => { if (!seeds.has(k)) seeds.set(k, (hash(k) % 997) / 31); return seeds.get(k) }
/** Uzak gelecek gevşektir: tel ne kadar ilerideyse o kadar salınır */
const slack = (w) => (w < 1 ? 0 : Math.min(1.7, w * 0.075))
const wave = (s, t, w) => Math.sin(s + t * 2.3 + w * 1.9) * 0.62 + Math.sin(s * 3.1 + t * 5.1 + w * 0.83) * 0.38
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)

/** Tel sayısı: kalınlık ekrana göre, 2,2 px'te bir tel (yakında kalınlaşır) */
export const threads = (h) => Math.max(1, Math.round(h / (h > 26 ? 3.2 : 2.2)))
/** Parçanın o haftadaki merkezi (uçuyorsa yoldaki yeri) */
export function yOf(e, s, j) {
  const y = e.yc(s.row, at(s.w + j)) + s.off[j] * e.k, f = s.fly
  if (!f) return y
  const t = ease(Math.min(1, f.t)), from = f.ys ? f.ys[Math.min(j, f.ys.length - 1)] : e.yc(f.row, at(f.w + j)) + f.off[j] * e.k
  return from + (y - from) * t - Math.sin(Math.PI * t) * 9 * f.lift
}
export const xShift = (e, s) => { const f = s.fly; return f ? (1 - ease(Math.min(1, f.t))) * ((f.wx ?? f.w) - s.w) * e.px : 0 }

/** Bir parçanın bütün telleri tek yolda. a, b: görünen hafta aralığı · loose: gelecek (tel tel) */
export function strand(e, s, a, b, loose, out = new Path2D()) {
  const j0 = Math.max(0, Math.floor(a) - s.w), j1 = Math.min(s.n - 1, Math.ceil(b) - s.w)
  if (j0 > j1) return null
  const px = e.px, dx = xShift(e, s), full = s.h * e.k * s.grow, m = loose ? threads(s.pct * e.k) : 1, sd = seed(s.pr + s.k), amp = loose ? Math.min(1, px / 22) : 0, ys = []
  for (let j = j0; j <= j1; j++) ys.push(yOf(e, s, j))
  const joinL = j0 === 0 && !s.fly && s.prev && !s.prev.fly ? s.prev : null, joinR = j1 === s.n - 1 && !s.fly && s.next && !s.next.fly ? s.next : null
  const yl = joinL && (yOf(e, joinL, joinL.n - 1) + ys[0]) / 2, yr = joinR && (yOf(e, joinR, 0) + ys[ys.length - 1]) / 2
  for (let t = 0; t < m; t++) {
    const f = (t + 0.5) / m - 0.5, y = (j) => { const w = s.w + j; return ys[j - j0] + f * full * s.puff[j] * (1 + slack(w) * 0.16) + wave(sd, t, w) * slack(w) * amp }
    const frayL = joinL ? 0 : wave(sd, t, 7) * Math.min(3, px * 0.1), frayR = joinR ? 0 : wave(sd, t, 3) * Math.min(4, px * 0.14)
    let x = e.x(s.w + j0 + 0.5) + dx, yy = y(j0)
    out.moveTo(x - px / 2 + frayL, joinL ? yl + f * (full + joinL.h * e.k) / 2 : yy)
    if (joinL) out.bezierCurveTo(x - px * 0.25, yl + f * (full + joinL.h * e.k) / 2, x - px * 0.25, yy, x, yy); else out.lineTo(x, yy)
    for (let j = j0 + 1; j <= j1; j++) { const n = y(j); out.bezierCurveTo(x + px * 0.46, yy, x + px * 0.54, n, x + px, n); x += px; yy = n }
    if (joinR) { const n = yr + f * (full + joinR.h * e.k) / 2; out.bezierCurveTo(x + px * 0.25, yy, x + px * 0.25, n, x + px / 2, n) } else out.lineTo(x + px / 2 + frayR, yy)
  }
  return { path: out, width: loose ? (full / m) * 0.86 : full, m, h: full }
}
/** Satırdan satıra geçen iplik: noktalar [[x, y]…] */
export function crossing(e, h) {
  const { a, b, w } = h, i = Math.min(a.n - 1, Math.max(0, w - 1 - a.w)), j = Math.min(b.n - 1, Math.max(0, w - b.w))
  const lane = (((h.q * 5) % 7) - 3) * Math.min(2.2, e.px * 0.07), wide = Math.min(e.px * 0.42, 13), xm = e.x(w) + lane, x0 = xm - wide, x1 = xm + wide
  const y0 = yOf(e, a, i), y1 = yOf(e, b, j), dir = Math.sign(y1 - y0), r = Math.min(Math.abs(y1 - y0) / 2, wide), out = [[x0 - 3, y0], [x0, y0]]
  // Yatay kopar, dik iner, yatay katılır: elle geçirilmiş iplik
  for (let q = 1; q <= 5; q++) { const t = (q / 5) * (Math.PI / 2); out.push([x0 + wide * Math.sin(t), y0 + dir * r * (1 - Math.cos(t))]) }
  const n = Math.max(2, Math.round((Math.abs(y1 - y0) - 2 * r) / 10))
  for (let q = 1; q <= n; q++) { const t = q / n; out.push([xm + Math.sin(Math.PI * t) * lane * 0.4, y0 + dir * r + (y1 - y0 - 2 * dir * r) * t]) }
  for (let q = 1; q <= 5; q++) { const t = (q / 5) * (Math.PI / 2); out.push([x1 - wide * Math.cos(t), y1 - dir * r * (1 - Math.sin(t))]) }
  out.push([x1 + 3, y1])
  return out
}
export function trace(pts, dy = 0, dx = 0, out = new Path2D()) {
  if (pts.length < 2) return out
  out.moveTo(pts[0][0] + dx, pts[0][1] + dy)
  for (let i = 1; i < pts.length - 1; i++) out.quadraticCurveTo(pts[i][0] + dx, pts[i][1] + dy, (pts[i][0] + pts[i + 1][0]) / 2 + dx, (pts[i][1] + pts[i + 1][1]) / 2 + dy)
  const l = pts[pts.length - 1]
  out.lineTo(l[0] + dx, l[1] + dy)
  return out
}
/** Satırın kendi teli: izin yoksa kesintisiz. f: satır içindeki yeri (-0,5 … 0,5) */
export function bare(e, row, f, base, a, b, out) {
  const i0 = Math.max(0, at(Math.floor(a))), i1 = Math.min(WEEKS - 1, at(Math.ceil(b))), px = e.px, sd = seed(`r${row}`), h = base * e.k
  const y = (i) => { const w = i + FIRST; return e.yc(row, i) + f * (h + e.body.H[row * WEEKS + i] * e.k) + wave(sd, f * 9, w) * slack(w) * 0.75 }
  let pen = false, x = e.x(i0 + FIRST + 0.5)
  for (let i = i0; i <= i1; i++, x += px) {
    if (e.body.away[row * WEEKS + i] > 0) { pen = false; continue }
    const n = y(i)
    if (!pen) { out.moveTo(x - px / 2, n); out.lineTo(x, n); pen = true } else { const o = y(i - 1); out.bezierCurveTo(x - px * 0.54, o, x - px * 0.46, n, x, n) }
    if (i === i1 || e.body.away[row * WEEKS + i + 1] > 0) out.lineTo(x + px / 2, n)
  }
}
/** Kumaşın üst ya da alt kenarı: [[x, y]…] soldan bugüne */
export function selvedge(e, side, a) {
  const row = side < 0 ? e.body.order[0] : e.body.order[e.body.order.length - 1], out = [], half = e.pitch(row) / 2 + 2
  for (let w = Math.max(FIRST, Math.floor(a)); w <= 0; w++) out.push([w === 0 ? e.x(NOW) : e.x(w + 0.5), e.yc(row, at(w)) + side * half])
  out.unshift([Math.max(e.x(FIRST), e.box.left - 14), out[0][1]])
  return out
}
