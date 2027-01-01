// Karanın gövdesi: kıyı halkaları levhaya kırpılır, köşeleri yumuşar, yükseltilir. Dağ sıraları derinlik için; yükseklikleri abartılı ve kabataslaktır.
import { BufferGeometry, Float32BufferAttribute, ShapeUtils, Vector2 } from "three"
import { COAST, flat } from "./geo.js"
import { BOARD } from "./look.js"

const [X0, Y0, X1, Y1] = BOARD
const SIDES = [[(p) => p[0] >= X0, (a, b) => cut(a, b, 0, X0)], [(p) => p[0] <= X1, (a, b) => cut(a, b, 0, X1)], [(p) => p[1] >= Y0, (a, b) => cut(a, b, 1, Y0)], [(p) => p[1] <= Y1, (a, b) => cut(a, b, 1, Y1)]]
function cut(a, b, i, v) { const t = (v - a[i]) / (b[i] - a[i]), p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; p[i] = v; return p }
const clip = (ring) => SIDES.reduce((q, [inside, hit]) => q.flatMap((p, i) => { const o = q[(i + q.length - 1) % q.length], now = inside(p), was = inside(o); return now ? (was ? [p] : [hit(o, p), p]) : was ? [hit(o, p)] : [] }), ring)
const border = (p) => p[0] === X0 || p[0] === X1 || p[1] === Y0 || p[1] === Y1
/** Köşe yumuşatma (Chaikin); levhanın kenarındaki noktalar yerinde kalır */
const soft = (q) => q.flatMap((p, i) => { const n = q[(i + 1) % q.length]; return border(p) && border(n) ? [p] : [[p[0] * 0.75 + n[0] * 0.25, p[1] * 0.75 + n[1] * 0.25], [p[0] * 0.25 + n[0] * 0.75, p[1] * 0.25 + n[1] * 0.75]] })
const area = (q) => q.reduce((a, p, i) => { const n = q[(i + 1) % q.length]; return a + p[0] * n[1] - n[0] * p[1] }, 0) / 2
export const RINGS = COAST.map(clip).filter((q) => q.length > 2 && Math.abs(area(q)) > 0.35).map((q) => { const r = soft(soft(q)); return area(r) < 0 ? r.reverse() : r })
const BOXES = RINGS.map((q) => [Math.min(...q.map((p) => p[0])), Math.min(...q.map((p) => p[1])), Math.max(...q.map((p) => p[0])), Math.max(...q.map((p) => p[1]))])
/** Nokta karada mı: taşıt suyun içine gömülmesin, kıyının üstüne çıksın */
export const onLand = (x, y) => RINGS.some((q, n) => { const b = BOXES[n]; if (x < b[0] || x > b[2] || y < b[1] || y > b[3]) return false; let odd = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) { const [ax, ay] = q[i], [bx, by] = q[j]; if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) odd = !odd } return odd })

const geo = (pos, nor, tint) => { const g = new BufferGeometry(); g.setAttribute("position", new Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new Float32BufferAttribute(nor, 3)); g.setAttribute("color", new Float32BufferAttribute(tint, 3)); return g }
/** Kara: üstü ve duvarı; renk yerine "tint" (1,0,0 üst · 0,1,0 duvar · 0,0,1 kar) taşır, tonu gölgeleyici koyar. Yükseklik 1: sahne ölçekler */
export function landBody() {
  const pos = [], nor = [], tint = []
  for (const q of RINGS) {
    for (const [a, b, c] of ShapeUtils.triangulateShape(q.map((p) => new Vector2(p[0], p[1])), [])) for (const i of [a, c, b]) { pos.push(q[i][0], 1, q[i][1]); nor.push(0, 1, 0); tint.push(1, 0, 0) }
    q.forEach((p, i) => { const n = q[(i + 1) % q.length], dx = n[0] - p[0], dy = n[1] - p[1], l = Math.hypot(dx, dy) || 1, N = [dy / l, 0, -dx / l]; for (const [u, h] of [[p, 1], [n, 1], [n, 0], [p, 1], [n, 0], [p, 0]]) { pos.push(u[0], h, u[1]); nor.push(...N); tint.push(0, 1, 0) } })
  }
  return geo(pos, nor, tint)
}
/** Kıyı çizgisi parçaları [x, y, z, x, y, z…]: levhanın kesik kenarı kıyı değildir */
export const coastLines = (h) => RINGS.flatMap((q) => q.flatMap((p, i) => { const n = q[(i + 1) % q.length]; return border(p) && border(n) ? [] : [p[0], h, p[1], n[0], h, n[1]] }))

/** [yol (boylam, enlem), tepe sayısı, boy] */
const RANGES = [
  [[[-123, 52], [-115, 46], [-108, 39], [-106, 33]], 11, 1.15], [[[-106, 26], [-101, 20]], 4, 0.8], [[[-76, 5], [-78, -7], [-70, -16], [-68, -26], [-71, -40]], 14, 1.15], [[[-82, 36], [-75, 42]], 4, 0.6],
  [[[-7, 31.5], [3, 35]], 5, 0.8], [[[-1, 42.7], [2, 42.5]], 2, 0.6], [[[6.5, 45], [13.5, 47]], 4, 1], [[[20, 49], [25, 46]], 3, 0.65], [[[8, 61], [15, 66]], 5, 0.85], [[[31, 37.2], [41, 38.8]], 4, 0.75], [[[41, 43.2], [47, 41.5]], 3, 0.95],
  [[[46, 35], [54, 29.5]], 5, 0.85], [[[58.5, 52], [60, 65]], 5, 0.7], [[[69, 35.5], [77, 35], [84, 29.5], [95, 28.5]], 12, 1.5], [[[72, 41], [86, 43]], 6, 1.05], [[[88, 50], [99, 51]], 4, 0.85], [[[97, 33], [102, 27]], 4, 1],
  [[[38, 12], [39, 7]], 4, 0.8], [[[29, -30], [30.500, -25]], 3, 0.65], [[[146, -19], [149, -33]], 5, 0.6], [[[137, 36], [139.500, 37.500]], 2, 0.7], [[[126, 64], [138, 62]], 5, 0.8], [[[106, 56], [118, 57]], 4, 0.7],
]
const ROCK = [0.72, 0.28, 0]
const rnd = (i) => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v) }
/** fine: bölgeye yaklaşılınca tepeler küçülür ve çoğalır, iri taşlar gibi durmaz */
export function peaks(fine = false) {
  const pos = [], nor = [], tint = []
  let n = 0
  const tri = (a, b, c, t) => { const u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]), m = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = (Math.hypot(...m) || 1) * (m[1] < 0 ? -1 : 1); for (const p of l < 0 ? [a, c, b] : [a, b, c]) { pos.push(...p); nor.push(m[0] / l, m[1] / l, m[2] / l); tint.push(...t) } }
  for (const [line, few, big] of RANGES) {
    const count = fine ? few * 4 : few, size = fine ? big * 0.4 : big, spread = fine ? big * 4.4 : big * 2.6
    const way = line.map(flat), len = way.slice(1).map((p, i) => Math.hypot(p[0] - way[i][0], p[1] - way[i][1])), all = len.reduce((a, b) => a + b, 0)
    for (let i = 0; i < count; i++) {
      let d = ((i + 0.5) / count) * all, j = 0; while (j < len.length - 1 && d > len[j]) d -= len[j++]
      const t = d / len[j], x = way[j][0] + (way[j + 1][0] - way[j][0]) * t + (rnd(++n) - 0.5) * spread, y = way[j][1] + (way[j + 1][1] - way[j][1]) * t + (rnd(++n) - 0.5) * spread
      if (!onLand(x, y)) continue
      const r = (1.15 + rnd(++n) * 0.75) * size, h = (1.3 + rnd(++n) * 1.1) * size, K = 6, foot = Array.from({ length: K }, (_, q) => { const a = ((q + rnd(n + q) * 0.5) / K) * 6.283, e = r * (0.8 + rnd(n + q + 9) * 0.4); return [x + Math.cos(a) * e, 0, y + Math.sin(a) * e] }), top = [x + (rnd(n + 3) - 0.5) * r * 0.4, h, y + (rnd(n + 4) - 0.5) * r * 0.4], snow = big > 0.9 && h > (fine ? 0.78 : 1.9), at = (p) => p.map((v, q) => v + (top[q] - v) * 0.62)
      foot.forEach((p, q) => { const o = foot[(q + 1) % K]; if (!snow) return tri(p, o, top, ROCK); tri(p, o, at(o), ROCK); tri(p, at(o), at(p), ROCK); tri(at(p), at(o), top, [0, 0, 1]) })
      n += K
    }
  }
  return geo(pos, nor, tint)
}
