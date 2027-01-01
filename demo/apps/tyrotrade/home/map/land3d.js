// Karanın gövdesi, üç biçimde. `doga`: kıyıdan yükselen kara, üstünde orman, kum ve kar lekeleri, dağlar, ağaçlar. `kat`: kat kat kesilmiş kâğıt, içeriye ve dağlara
// doğru yükselir. `tas`: altıgen taşlar. Dağ sıraları derinlik içindir, yükseklikleri abartılı ve kabataslaktır. Köşe rengi yerine [ton sırası, duvar mı] taşınır; rengi gölgeleyici koyar.
import { BufferAttribute, BufferGeometry, ShapeUtils, Vector2 } from "three"
import { COAST, flat } from "./geo.js"
import { BOARD } from "./look.js"
import { blobAt, field, region, SPOTS } from "./fields.js"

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

/** Üçgen biriktirici: t = ton sırası, wall = duvar payı (0–1). Diziler dolunca ikiye katlanır */
class Bag {
  n = 0; pos = new Float32Array(9000); nor = new Float32Array(9000); tint = new Float32Array(9000)
  put(p, n, t, wall = 0) {
    const i = this.n * 3
    if (i + 3 > this.pos.length) for (const k of ["pos", "nor", "tint"]) { const big = new Float32Array(this[k].length * 2); big.set(this[k]); this[k] = big }
    const { pos, nor, tint } = this; pos[i] = p[0]; pos[i + 1] = p[1]; pos[i + 2] = p[2]; nor[i] = n[0]; nor[i + 1] = n[1]; nor[i + 2] = n[2]; tint[i] = t; tint[i + 1] = wall; this.n++
  }
  tri(a, b, c, t, wall = 0) { const u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]), m = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], s = m[1] < 0 ? -1 : 1, l = (Math.hypot(...m) || 1) * s, n = m.map((v) => v / l); for (const p of s < 0 ? [a, c, b] : [a, b, c]) this.put(p, n, t, wall) }
  /** Yere paralel dışbükey çokgen */
  top(q, y, t) { for (let i = 1; i < q.length - 1; i++) for (const p of [q[0], q[i], q[i + 1]]) this.put([p[0], y, p[1]], [0, 1, 0], t) }
  side([a, b], n, y0, y1, t, wall = 1) { for (const [p, y] of [[a, y1], [b, y1], [b, y0], [a, y1], [b, y0], [a, y0]]) this.put([p[0], y, p[1]], n, t, wall) }
  done() { const g = new BufferGeometry(); for (const [k, name] of [["pos", "position"], ["nor", "normal"], ["tint", "color"]]) g.setAttribute(name, new BufferAttribute(this[k].slice(0, this.n * 3), 3)); return g }
}
let BODY = null
/** Kıyıdan kesilen gövde: { top, wall } ayrı; yükseklik 1, sahne ölçekler */
export function landBody() {
  if (BODY) return BODY
  const top = new Bag(), wall = new Bag()
  for (const q of RINGS) {
    for (const [a, b, c] of ShapeUtils.triangulateShape(q.map((p) => new Vector2(p[0], p[1])), [])) for (const i of [a, c, b]) top.put([q[i][0], 1, q[i][1]], [0, 1, 0], 0)
    q.forEach((p, i) => { const n = q[(i + 1) % q.length], dx = n[0] - p[0], dy = n[1] - p[1], l = Math.hypot(dx, dy) || 1; wall.side([p, n], [dy / l, 0, -dx / l], 0, 1, 0) })
  }
  return (BODY = { top: top.done(), wall: wall.done() })
}
/** Kıyı çizgisi parçaları [x, y, z, x, y, z…]: levhanın kesik kenarı kıyı değildir */
export const coastLines = (h) => RINGS.flatMap((q) => q.flatMap((p, i) => { const n = q[(i + 1) % q.length]; return border(p) && border(n) ? [] : [p[0], h, p[1], n[0], h, n[1]] }))

/** [yol (boylam, enlem), tepe sayısı, boy] */
const RANGES = [
  [[[-123, 52], [-115, 46], [-108, 39], [-106, 33]], 11, 1.15], [[[-106, 26], [-101, 20]], 4, 0.8], [[[-76, 5], [-78, -7], [-70, -16], [-68, -26], [-71, -40]], 14, 1.15], [[[-82, 36], [-75, 42]], 4, 0.6],
  [[[-7, 31.5], [3, 35]], 5, 0.8], [[[-1, 42.7], [2, 42.5]], 2, 0.6], [[[6.5, 45], [13.5, 47]], 4, 1], [[[20, 49], [25, 46]], 3, 0.65], [[[8, 61], [15, 66]], 5, 0.85], [[[31, 37.2], [41, 38.8]], 4, 0.75], [[[41, 43.2], [47, 41.5]], 3, 0.95],
  [[[46, 35], [54, 29.5]], 5, 0.85], [[[58.5, 52], [60, 65]], 5, 0.7], [[[69, 35.5], [77, 35], [84, 29.5], [95, 28.5]], 12, 1.5], [[[72, 41], [86, 43]], 6, 1.05], [[[88, 50], [99, 51]], 4, 0.85], [[[97, 33], [102, 27]], 4, 1],
  [[[38, 12], [39, 7]], 4, 0.8], [[[29, -30], [30.500, -25]], 3, 0.65], [[[146, -19], [149, -33]], 5, 0.6], [[[137, 36], [139.500, 37.500]], 2, 0.7], [[[126, 64], [138, 62]], 5, 0.8], [[[106, 56], [118, 57]], 4, 0.7],
].map(([line, count, size]) => { const way = line.map(flat), xs = way.map((p) => p[0]), ys = way.map((p) => p[1]); return { way, count, size, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] } })
const rnd = (i) => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v) }
/** Dağlık: 0 düz, 1 ve üstü sıradağın sırtı */
function ridge(x, y, width) {
  let m = 0
  for (const { way, size, box: b } of RANGES) { const far = width * size * 2.4; if (x < b[0] - far || x > b[2] + far || y < b[1] - far || y > b[3] + far) continue; for (let i = 1; i < way.length; i++) { const [a, b] = [way[i - 1], way[i]], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy))), d = Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t) / (width * size); if (d < 2.4) m = Math.max(m, size * Math.exp(-d * d)) } }
  return m
}

/** Tepeler. fine: bölgeye yaklaşılınca küçülür ve çoğalır, iri taşlar gibi durmaz */
export function peaks(fine = false) {
  const bag = new Bag(), K = 6; let n = 0
  for (const { way, count: few, size: big } of RANGES) {
    const count = fine ? few * 9 : Math.round(few * 1.7), size = fine ? big * 0.34 : big * 0.8, spread = fine ? big * 3.2 : big * 2.4
    const len = way.slice(1).map((p, i) => Math.hypot(p[0] - way[i][0], p[1] - way[i][1])), all = len.reduce((a, b) => a + b, 0)
    for (let i = 0; i < count; i++) {
      let d = ((i + 0.5) / count) * all, j = 0; while (j < len.length - 1 && d > len[j]) d -= len[j++]
      const t = d / len[j], x = way[j][0] + (way[j + 1][0] - way[j][0]) * t + (rnd(++n) - 0.5) * spread, y = way[j][1] + (way[j + 1][1] - way[j][1]) * t + (rnd(++n) - 0.5) * spread
      if (!onLand(x, y)) continue
      const r = (1.15 + rnd(++n) * 0.75) * size, h = (1.3 + rnd(++n) * 1.1) * size, foot = Array.from({ length: K }, (_, q) => { const a = ((q + rnd(n + q) * 0.5) / K) * 6.283, e = r * (0.8 + rnd(n + q + 9) * 0.4); return [x + Math.cos(a) * e, 0, y + Math.sin(a) * e] }), top = [x + (rnd(n + 3) - 0.5) * r * 0.4, h, y + (rnd(n + 4) - 0.5) * r * 0.4], snow = big > 0.7 && h > (fine ? 0.5 : 1.3), at = (p) => p.map((v, q) => v + (top[q] - v) * 0.55)
      foot.forEach((p, q) => { const o = foot[(q + 1) % K]; if (!snow) return bag.tri(p, o, top, 4); bag.tri(p, o, at(o), 4); bag.tri(p, at(o), at(p), 4); bag.tri(at(p), at(o), top, 3) })
      n += K
    }
  }
  return bag.done()
}

/** Eş yükselti bölgesi: üstü y1'de düz, kenarı y0'a iner (y0 == y1: yalnız yüzey) */
const slab = (bag, f, t, y0, y1, tone) => region(f, t, (q) => bag.top([...q].reverse(), y1, tone), y1 <= y0 ? undefined : (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; bag.side([a, b], [-dy / l, 0, dx / l], y0, y1, tone, 0.55) })
/** Orman, kum, kar: karanın üstüne boyanan düz lekeler (kıyıyı sahne keser) */
export function patches(box, s) {
  const bag = new Bag()
  for (const k of [1, 2, 3]) { const list = SPOTS[k]; slab(bag, field(box, s, (x, y) => blobAt(list, x, y)), 0.5, 1, 1, k) }
  return bag.done()
}
/** Karanın ızgaraya basılmış hâli: kara 1, deniz 0. Binlerce noktayı tek tek kıyıya sormaktan çok daha hızlı */
function mask(box, s) {
  const nx = Math.ceil((box[2] - box[0]) / s) + 1, ny = Math.ceil((box[3] - box[1]) / s) + 1, cv = document.createElement("canvas"); cv.width = nx; cv.height = ny
  const c = cv.getContext("2d", { willReadFrequently: true }); c.setTransform(1 / s, 0, 0, 1 / s, -box[0] / s, -box[1] / s); c.beginPath()
  for (const q of RINGS) { q.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath() }
  c.fill()
  const px = c.getImageData(0, 0, nx, ny).data, m = new Float32Array(nx * ny); for (let i = 0; i < m.length; i++) m[i] = px[i * 4 + 3] / 255
  return { m, nx, ny, at: (x, y) => m[Math.floor((y - box[1]) / s) * nx + Math.floor((x - box[0]) / s)] > 0.5 }
}
/** Ormanda seyrek ağaçlar */
export function trees(box, step) {
  const bag = new Bag(), list = SPOTS[1], K = 5; let n = 0
  for (let y = box[1]; y < box[3]; y += step) for (let x = box[0]; x < box[2]; x += step) {
    const a = x + (rnd(++n) - 0.5) * step * 0.9, b = y + (rnd(++n) - 0.5) * step * 0.9
    if (rnd(++n) > 0.62 || blobAt(list, a, b) < 0.72 || ridge(a, b, 2) > 0.3 || !onLand(a, b)) continue
    const r = step * (0.17 + rnd(++n) * 0.07), h = r * 2.5, foot = Array.from({ length: K }, (_, q) => [a + Math.cos((q / K) * 6.283) * r, 0, b + Math.sin((q / K) * 6.283) * r])
    foot.forEach((p, q) => bag.tri(p, foot[(q + 1) % K], [a, h, b], 5))
  }
  return bag.done()
}
export const STEPS = [1, 1.5, 2.05, 2.75, 3.6] // katların yüksekliği; 1 kıyının kendisi
/** Katlar: kıyıdan içeri ve sıradağlara doğru yükselen, biri ötekinin üstünde dört kâğıt. spread: kıyıdan kaç derece içeride başlar */
export function terraces(box, s, spread) {
  let { m, nx, ny } = mask(box, s)
  // Üç kutu bulanıklığı: kıyıda yarım, içeride bir
  const R = Math.max(1, Math.round(spread / s / 1.7)), blur = (a, w, h, dx, dy) => { const o = new Float32Array(a.length); for (let j = 0; j < h; j++) { let sum = 0; const at = (i) => a[j * dy + Math.min(w - 1, Math.max(0, i)) * dx]; for (let i = -R; i <= R; i++) sum += at(i); for (let i = 0; i < w; i++) { o[j * dy + i * dx] = sum / (R * 2 + 1); sum += at(i + R + 1) - at(i - R) } } return o }
  for (let k = 0; k < 3; k++) { m = blur(m, nx, ny, 1, nx); m = blur(m, ny, nx, nx, 1) }
  // Sırtlar cetvelle çizilmiş gibi durmasın: yer biraz kaydırılır, boy dalgalanır
  const wave = (x, y) => Math.sin(x * 0.83 + y * 0.41) + 0.6 * Math.sin(y * 1.27 - x * 0.52) + 0.45 * Math.sin(x * 2.1 + y * 1.7), rise = (x, y) => ridge(x + wave(y * 1.1, x) * spread * 0.34, y + wave(x, y * 0.9) * spread * 0.34, spread * 1.05) * (0.92 + 0.16 * wave(x * 0.7 + 9, y * 0.8))
  const F = field(box, s, (x, y, i, j) => { const f = Math.max(0, (m[j * nx + i] - 0.5) * 2); return f <= 0 ? 0 : f * 0.5 + Math.min(1, f * 1.6) * rise(x, y) * 0.75 + 0.03 * Math.sin(x * 0.7 + y * 0.45) })
  return [0.27, 0.47, 0.72, 1.02].map((t, i) => { const bag = new Bag(); slab(bag, F, t, STEPS[i], STEPS[i + 1], i + 1); return bag.done() })
}
/** Altıgen taşlar: merkezi karada olan her hücreye bir taş; dağda yükselir, tonu açılır. Yalnız bakana dönük üç yüzü vardır */
export function stones([x0, y0, x1, y1], p) {
  const bag = new Bag(), dy = p * 0.866, r = (p / Math.sqrt(3)) * 0.9, six = Array.from({ length: 6 }, (_, i) => [Math.sin((i / 6) * 6.2832) * r, Math.cos((i / 6) * 6.2832) * r]), land = mask([x0, y0, x1, y1], p / 4)
  let row = 0
  for (let y = y0; y < y1; y += dy, row++) for (let x = x0 + (row % 2) * p * 0.5; x < x1; x += p) {
    if (!land.at(x, y)) continue
    const m = ridge(x, y, 3.2), k = rnd(x * 3.1 + y * 7.7), h = 0.8 + m * 2.3 + k * 0.35, tone = m > 0.85 ? 4 : m > 0.55 ? 3 : m > 0.25 ? 2 : k > 0.72 ? 1 : 0, q = six.map(([a, b]) => [x + a, y + b])
    bag.top(q, h, tone)
    for (const i of [5, 0, 1]) { const a = q[i % 6], b = q[(i + 1) % 6]; if (b[1] + a[1] < y * 2) continue; const nx = a[1] - b[1], ny = b[0] - a[0], l = Math.hypot(nx, ny) || 1; bag.side([a, b], [Math.abs(nx / l) * Math.sign(a[0] + b[0] - 2 * x), 0, Math.abs(ny / l)], 0, h, tone, 0.6) }
  }
  return bag.done()
}
