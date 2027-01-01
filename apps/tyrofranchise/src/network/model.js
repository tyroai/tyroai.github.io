// Veri → ışık. Bayinin boyu ve parlaklığı, illerin çukuru, işletmelerin yanış ve sönüş günü. Hepsi seçicilerden; burada yalnız ölçekleme var.
import { allDealers, B, bizPoints, dateOf, dealers, memo, monthDate, networkAt, NOW, offsetOf, provinces, S, view } from "@/state/index.js"
import { facts } from "@/state/facts.js"
import { REACH } from "@/state/growth.js"
import { clamp } from "@tyro/ui"
import { X, Y } from "./pins.js"

/** Ayın son günü (bugüne göre gün). Zamanın sürekli hâli gündür: ay sırası ile gün arasında gidip gelinir */
export const ENDS = Array.from({ length: NOW + 1 }, (_, m) => (m === NOW ? 0 : offsetOf(monthDate(m + 1)) - 1))
export const FIRST = ENDS[0]
export function monthAt(t) { let m = 0; while (m < NOW && ENDS[m + 1] <= t) m++; return m >= NOW ? NOW : m + clamp((t - ENDS[m]) / Math.max(1, ENDS[m + 1] - ENDS[m]), 0, 1) }
export const dayAt = (m) => { const a = Math.floor(m), b = Math.min(NOW, a + 1); return ENDS[a] + (ENDS[b] - ENDS[a]) * (m - a) }
export const dateAt = (t) => dateOf(Math.round(t))

/** Kullanıcının adaydan açtığı bayi: yalnız bugün vardır */
const fresh = (d) => d.id.startsWith("b-a")
const line = (v, a, b) => clamp((v - a) / (b - a), 0, 1)
/** Büyümenin ışığı: küçülen söner (0), yeni bayi parlaktır */
export const glowOf = (g) => (g == null ? 0.95 : g < 0 ? 0 : 0.2 + 0.8 * line(g, 0, 0.26))

/** Lambalar: { id, i, name, city, plate, region, x, y (kalabalıkta aralanmış), tx, ty (gerçek yer), opened } */
export const lamps = memo(() => {
  const list = dealers().map((d) => ({ id: d.id, i: d.i, name: d.name, city: d.city, plate: d.plate, region: d.region, tx: X(d.lon), ty: Y(d.lat), x: X(d.lon), y: Y(d.lat), opened: fresh(d) ? 0 : d.opened }))
  // Uzaktan bakışta üst üste binen komşular aralanır (x, y); yaklaşınca gerçek yerlerine yaklaşırlar (tx, ty: yalnız çubuk kalınlığı kadar pay)
  for (const [X1, Y1, gap] of [["tx", "ty", 0.075], ["x", "y", 0.14]]) for (let k = 0; k < 40; k++) for (let a = 0; a < list.length; a++) for (let b = a + 1; b < list.length; b++) {
    const p = list[a], q = list[b], dx = q[X1] - p[X1], dy = q[Y1] - p[Y1], d = Math.hypot(dx, dy) || 0.001
    if (d < gap) { const s = ((gap - d) / d) * 0.25; p[X1] -= dx * s; p[Y1] -= dy * s; q[X1] += dx * s; q[Y1] += dy * s }
  }
  return list
}, ["opened", "cand"])

/** Bir ölçünün 25 ayı: { h, g, r }[m] → lamba başına boy (0-1), parlaklık (0-1), zemine katkısı (−1…1) */
export const shapeAt = memo((metric) => {
  const all = Array.from({ length: NOW + 1 }, (_, m) => networkAt(m, metric)), top = Math.max(1, ...all.flatMap((rows) => rows.map((r) => (metric === "buyume" ? 0 : r.value ?? 0))))
  return all.map((rows) => {
    const n = rows.length, h = new Float32Array(n), g = new Float32Array(n), r = new Float32Array(n)
    rows.forEach((d, k) => {
      if (!d.open) return
      const v = d.value ?? 0
      if (metric === "buyume") { const x = d.growth ?? 0.12; h[k] = x >= 0 ? 0.08 + 0.92 * clamp(x / 0.7, 0, 1) ** 0.75 : 0.05; g[k] = glowOf(d.growth); r[k] = x >= 0 ? h[k] * 0.8 : -clamp(-x / 0.12, 0.3, 1) }
      else if (metric === "kayip") { h[k] = (v / top) ** 0.8; g[k] = 0; r[k] = -h[k] }
      else { h[k] = Math.max(0.07, (v / top) ** 0.58); g[k] = glowOf(d.growth); r[k] = h[k] }
    })
    return { h, g, r }
  })
})

/** İllerin çukuru: bayi yokken ulaşılmamış işletme kadar derin. { plate, opened: ilk bayinin açıldığı gün | null, depth } */
export const pits = memo(() => {
  const all = allDealers(), rows = provinces(), top = Math.max(1, ...rows.filter((p) => p.empty).map((p) => p.gap))
  return rows.map((p) => {
    const here = all.filter((d) => d.plate === p.plate)
    return { plate: p.plate, depth: clamp(Math.round(p.potential * REACH) / top, 0, 1) ** 0.8, opened: here.length ? Math.min(...here.map((d) => (fresh(d) ? 0 : d.opened))) : null }
  })
}, ["opened", "cand"])

/** İşletme kıvılcımları: { n, x, y, start, end, lamp }. Her işletme kendi gününde yanar, son aboneliği bitince söner */
export const sparks = memo(() => {
  const own = view.get().dealer, p = bizPoints(), end = facts().end, a = new Float32Array(B.n).fill(9999), z = new Float32Array(B.n).fill(-9999)
  for (let s = 0; s < S.n; s++) { const b = S.biz[s]; if (S.start[s] < a[b]) a[b] = S.start[s]; if (end[s] > z[b]) z[b] = end[s] }
  const list = dealers(), slot = new Map(list.map((d, k) => [d.i, k])), keep = []
  for (let b = 0; b < B.n; b++) if ((!own || slot.has(B.dealer[b])) && z[b] >= FIRST) keep.push(b)
  const out = { n: keep.length, x: new Float32Array(keep.length), y: new Float32Array(keep.length), start: new Float32Array(keep.length), end: new Float32Array(keep.length), lamp: new Uint8Array(keep.length) }
  keep.forEach((b, k) => { out.x[k] = X(p.lon[b]); out.y[k] = Y(p.lat[b]); out.start[k] = a[b]; out.end[k] = z[b] >= 0 ? 1e6 : z[b]; out.lamp[k] = slot.get(B.dealer[b]) })
  return out
}, ["paid", "grace", "gone"])
