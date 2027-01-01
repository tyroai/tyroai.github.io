// Karanın bilgisi, çizimden bağımsız: kıyı halkaları, "karada mı", sıradağlar ve verinin karayı kabartıp boyaması. three istemez; düz harita da 3B sahne de okur.
import { COAST, flat } from "./geo.js"
import { BOARD } from "./look.js"

const [X0, Y0, X1, Y1] = BOARD
const SIDES = [[(p) => p[0] >= X0, (a, b) => cut(a, b, 0, X0)], [(p) => p[0] <= X1, (a, b) => cut(a, b, 0, X1)], [(p) => p[1] >= Y0, (a, b) => cut(a, b, 1, Y0)], [(p) => p[1] <= Y1, (a, b) => cut(a, b, 1, Y1)]]
function cut(a, b, i, v) { const t = (v - a[i]) / (b[i] - a[i]), p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; p[i] = v; return p }
const clip = (ring) => SIDES.reduce((q, [inside, hit]) => q.flatMap((p, i) => { const o = q[(i + q.length - 1) % q.length], now = inside(p), was = inside(o); return now ? (was ? [p] : [hit(o, p), p]) : was ? [hit(o, p)] : [] }), ring)
export const border = (p) => p[0] === X0 || p[0] === X1 || p[1] === Y0 || p[1] === Y1
/** Köşe yumuşatma (Chaikin); levhanın kenarındaki noktalar yerinde kalır */
const soft = (q) => q.flatMap((p, i) => { const n = q[(i + 1) % q.length]; return border(p) && border(n) ? [p] : [[p[0] * 0.75 + n[0] * 0.25, p[1] * 0.75 + n[1] * 0.25], [p[0] * 0.25 + n[0] * 0.75, p[1] * 0.25 + n[1] * 0.75]] })
const area = (q) => q.reduce((a, p, i) => { const n = q[(i + 1) % q.length]; return a + p[0] * n[1] - n[0] * p[1] }, 0) / 2
export const RINGS = COAST.map(clip).filter((q) => q.length > 2 && Math.abs(area(q)) > 0.35).map((q) => { const r = soft(soft(q)); return area(r) < 0 ? r.reverse() : r })
const BOXES = RINGS.map((q) => [Math.min(...q.map((p) => p[0])), Math.min(...q.map((p) => p[1])), Math.max(...q.map((p) => p[0])), Math.max(...q.map((p) => p[1]))])
/** Nokta karada mı: taşıt suyun içine gömülmesin, kıyının üstüne çıksın */
export const onLand = (x, y) => RINGS.some((q, n) => { const b = BOXES[n]; if (x < b[0] || x > b[2] || y < b[1] || y > b[3]) return false; let odd = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) { const [ax, ay] = q[i], [bx, by] = q[j]; if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) odd = !odd } return odd })

/** Karanın ızgaraya basılmış hâli: kara 1, deniz 0. Binlerce noktayı tek tek kıyıya sormaktan çok daha hızlı */
export function mask(box, s) {
  const nx = Math.ceil((box[2] - box[0]) / s) + 1, ny = Math.ceil((box[3] - box[1]) / s) + 1, cv = document.createElement("canvas"); cv.width = nx; cv.height = ny
  const c = cv.getContext("2d", { willReadFrequently: true }); c.setTransform(1 / s, 0, 0, 1 / s, -box[0] / s, -box[1] / s); c.beginPath()
  for (const q of RINGS) { q.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath() }
  c.fill()
  const px = c.getImageData(0, 0, nx, ny).data, m = new Float32Array(nx * ny); for (let i = 0; i < m.length; i++) m[i] = px[i * 4 + 3] / 255
  return { m, nx, ny, at: (x, y) => m[Math.floor((y - box[1]) / s) * nx + Math.floor((x - box[0]) / s)] > 0.5 }
}
/** [yol (boylam, enlem), tepe sayısı, boy] */
export const RANGES = [
  [[[-123, 52], [-115, 46], [-108, 39], [-106, 33]], 11, 1.15], [[[-106, 26], [-101, 20]], 4, 0.8], [[[-76, 5], [-78, -7], [-70, -16], [-68, -26], [-71, -40]], 14, 1.15], [[[-82, 36], [-75, 42]], 4, 0.6],
  [[[-7, 31.5], [3, 35]], 5, 0.8], [[[-1, 42.7], [2, 42.5]], 2, 0.6], [[[6.5, 45], [13.5, 47]], 4, 1], [[[20, 49], [25, 46]], 3, 0.65], [[[8, 61], [15, 66]], 5, 0.85], [[[31, 37.2], [41, 38.8]], 4, 0.75], [[[41, 43.2], [47, 41.5]], 3, 0.95],
  [[[46, 35], [54, 29.5]], 5, 0.85], [[[58.5, 52], [60, 65]], 5, 0.7], [[[69, 35.5], [77, 35], [84, 29.5], [95, 28.5]], 12, 1.5], [[[72, 41], [86, 43]], 6, 1.05], [[[88, 50], [99, 51]], 4, 0.85], [[[97, 33], [102, 27]], 4, 1],
  [[[38, 12], [39, 7]], 4, 0.8], [[[29, -30], [30.500, -25]], 3, 0.65], [[[146, -19], [149, -33]], 5, 0.6], [[[137, 36], [139.500, 37.500]], 2, 0.7], [[[126, 64], [138, 62]], 5, 0.8], [[[106, 56], [118, 57]], 4, 0.7],
].map(([line, count, size]) => { const way = line.map(flat), xs = way.map((p) => p[0]), ys = way.map((p) => p[1]); return { way, count, size, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] } })
export const rnd = (i) => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v) }
/** Dağlık: 0 düz, 1 ve üstü sıradağın sırtı */
export function ridge(x, y, width) {
  let m = 0
  for (const { way, size, box: b } of RANGES) { const far = width * size * 2.4; if (x < b[0] - far || x > b[2] + far || y < b[1] - far || y > b[3] + far) continue; for (let i = 1; i < way.length; i++) { const [a, b] = [way[i - 1], way[i]], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy))), d = Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t) / (width * size); if (d < 2.4) m = Math.max(m, size * Math.exp(-d * d)) } }
  return m
}


// ── Veri karayı kabartır: yükün toplandığı yer mavi, para yakan yer kırmızı yükselir ──
const WIDE = 19 // kabarmanın yarıçapı (px)
/** Küçük haritada (telefonda dünya) boylar da küçülür */
export const fitOf = (k) => Math.min(1, (k / 3.5) ** 0.72)
/** spots: [{ x, y, w: ağırlık, hot: para yakıyor }] · k: birim başına px → [mavi, kırmızı] 0–1, ve aynı yerin yüksekliği */
export function glow(x, y, spots, k) {
  let a = 0, b = 0, c = 0, d = 0
  const f = fitOf(k), R = WIDE * f
  for (const s of spots) { const q = ((x - s.x) ** 2 + (y - s.y) ** 2) * k * k; if (q > R * R * 14) continue; const near = Math.exp(-q / (R * R * 1.1)) * s.w, wide = s.w / (1 + q / (R * R * 0.8)) - s.w / 18.500; if (s.hot) { b += near; d += Math.max(0, wide) } else { a += near; c += Math.max(0, wide) } }
  return [1 - Math.exp(-c * 1.5), 1 - Math.exp(-d * 1.5), ((1 - Math.exp(-a * 1.3)) * 11 + (1 - Math.exp(-b * 1.3)) * 20) * f]
}
/** İğnelerin boyu (px): levhanın kalınlığı, hafif dalga, sıradağ ve veri */
export const THICK = 15
export const tall = (x, y, spots, k) => (THICK + 0.7 * Math.sin(x * 0.23 + y * 0.31) * Math.cos(y * 0.19 - x * 0.07) + Math.min(1.3, ridge(x, y, 3.4)) * 14) * fitOf(k) + glow(x, y, spots, k)[2]
