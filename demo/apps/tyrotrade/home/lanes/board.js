// Tahta: hatların, durakların ve taşıtların ekrandaki yeri. Saf hesap; çizen stage.js (3D) ya da Lanes.jsx (SVG).
// Bakış eğik ve paraleldir: x sağa, z aşağı (sin), y yukarı (cos). Aynı formül kamerada da, adlarda da geçerlidir.
import { stuck } from "../map/film.jsx"
import { LANES, pathsOf, seatOf, stopId } from "./lanes.js"

export const TILT = 50 * Math.PI / 180, SIN = Math.sin(TILT), COS = Math.cos(TILT)
export const R = 0.13, TOP = R * 2 + 0.03 // hattın yarıçapı ve üstü
const LONG = { ship: 1, box: 1, truck: 0.66, rail: 1.5, air: 0.95 }
const ALL = [-12.7, 14.95, -5.8, 5.9]
/** Ekran yeri (px) */
export const at = (v, x, z, y = 0) => [(x - v.cx) * v.k + v.w / 2, ((z - v.cz) * SIN - y * COS) * v.k + v.h / 2 + v.dy]

function fit([x0, x1, z0, z1], w, h, [t, r, b, l], most = 52) {
  const k = Math.min(most, (w - l - r) / (x1 - x0), (h - t - b) / ((z1 - z0) * SIN || 1))
  return { k, cx: (x0 + x1) / 2 - (l - r) / 2 / k, cz: (z0 + z1) / 2, dy: (t - b) / 2, w, h }
}
/** Örnekler arasında yer ve yön */
function pose(p, i, dir) {
  const a = Math.max(0, Math.min(p.length - 2, Math.floor(i))), f = Math.min(1, Math.max(0, i - a)), [x0, z0] = p[a], [x1, z1] = p[a + 1], b = p[Math.max(0, a - 2)], c = p[Math.min(p.length - 1, a + 3)]
  return { x: x0 + (x1 - x0) * f, z: z0 + (z1 - z0) * f, turn: Math.atan2((c[1] - b[1]) * dir, (c[0] - b[0]) * dir) }
}
const lengths = (p) => { const L = [0]; for (let j = 1; j < p.length; j++) L.push(L[j - 1] + Math.hypot(p[j][0] - p[j - 1][0], p[j][1] - p[j - 1][1])); return L }
const toLen = (L, i) => { const a = Math.min(L.length - 2, Math.max(0, Math.floor(i))); return L[a] + (L[a + 1] - L[a]) * (i - a) }
const toIdx = (L, s) => { let a = 0; while (a < L.length - 2 && L[a + 1] < s) a++; return a + (s - L[a]) / (L[a + 1] - L[a] || 1) }
/** Aynı koldaki taşıtlar üst üste binmesin: sıra korunur, arası en az `gap` */
function spread(list, L, gap) {
  list.sort((a, b) => a.s - b.s); const end = L[L.length - 1] - gap / 2
  for (let n = 1; n < list.length; n++) list[n].s = Math.max(list[n].s, list[n - 1].s + gap)
  for (let n = list.length - 1, top = end; n >= 0; n--) { list[n].s = Math.max(gap * 0.4, Math.min(list[n].s, top)); top = list[n].s - gap }
}

/**
 * reads: lanes.js › readLanes · focus: açık hattın kimliği ya da null
 * → { view, has: sevkiyatı olan hatlar, cars: [{ id, s, lane, x, z, y, turn, long, park }], stops: [{ key, id, lane, x, z, hot, usd, end, fork }] }
 */
export function boardOf({ reads, focus, w, h, phone, now }) {
  const one = focus ? LANES.find((l) => l.id === focus) : null, tall = Boolean(one && phone), cars = [], stops = []
  const paths = one ? pathsOf(one, tall).line : null
  let view
  if (one) {
    const P = paths.flatMap((t) => t.p), X = P.map((p) => p[0]), Z = P.map((p) => p[1])
    view = tall ? fit([-5.3, 4.9, Math.min(...Z), Math.max(...Z)], w, h, [86, 8, 40, 8], 40) : fit([Math.min(...X), Math.max(...X), Math.min(...Z) - 1.8, Math.max(...Z) + 0.3], w, h, [112, 78, 62, 78])
  } else view = fit(ALL, w, h, phone ? [26, 12, 20, 12] : [66, 66, 56, 66])
  const size = (phone ? (one ? 62 : 25) : one ? Math.min(104, view.k * 2.7) : Math.max(44, Math.min(70, view.k * 1.62))) / view.k

  for (const { lane, live } of reads) {
    if (one && lane !== one) continue
    const T = one ? paths : pathsOf(lane).map, byTrack = new Map(), park = new Map(), hot = new Map()
    for (const s of live) {
      if (stuck(s)) { const id = stopId(s.at), x = hot.get(id) ?? { usd: 0, ships: [] }; x.usd += s.risk.total; x.ships.push(s); hot.set(id, x) }
      const q = seatOf(s, lane, now); if (!q || q.stage === "open" || q.stage === "booked") continue
      if (q.stage === "sea") { const L = (byTrack.get(q.k) ?? byTrack.set(q.k, { L: lengths(T[q.k].p), list: [] }).get(q.k)); L.list.push({ ship: s, q, s: toLen(L.L, q.i) }) } else if (one) { const key = `${q.k}:${Math.round(q.i)}`; (park.get(key) ?? park.set(key, []).get(key)).push({ ship: s, q }) }
    }
    for (const [k, { L, list }] of byTrack) { spread(list, L, size * 1.12); for (const c of list) cars.push({ id: c.ship.id, s: c.ship, lane, ...pose(T[k].p, toIdx(L, c.s), c.q.dir), y: c.ship.mode === "air" ? TOP + 0.34 : TOP, long: size * LONG[c.ship.mode] }) }
    // Duran taşıtlar durağın arkasında sıralanır: en çok yakan önde
    for (const list of park.values()) list.sort((a, b) => b.ship.risk.total - a.ship.risk.total).slice(0, tall ? 2 : 3).forEach(({ ship, q }, n) => { const p = pose(T[q.k].p, q.i, 1); cars.push({ id: ship.id, s: ship, lane, x: p.x + (tall ? (q.k ? 3.1 : 1.5) + n * 1.75 : 0), z: p.z - (tall ? 0.1 : 0.84 + n * 0.86), y: 0.02, turn: 0, long: size * LONG[ship.mode] * 0.86, park: true }) })
    const seen = new Set()
    T.forEach((t, k) => t.stops.forEach((x, n) => { if (seen.has(x.id)) return; seen.add(x.id); const [a, b] = t.p[x.i], q = hot.get(x.id); stops.push({ key: `${lane.id}:${x.id}`, id: x.id, lane, x: a, z: b, hot: Boolean(q), usd: q?.usd ?? 0, ships: q?.ships ?? [], fork: one && !tall && k === 0 && T[1]?.stops[0].id === x.id ? (T[1].p.at(-1)[0] < T[1].p[0][0] ? "r" : "l") : "", end: n === 0 || n === t.stops.length - 1, side: lane.yon?.[x.id] ?? lane.yan, k }) }))
  }
  return { view, cars, stops, one, tall, size, has: new Set(reads.map((r) => r.lane.id)) }
}
/** Telefonda açık hattın boyu durak sayısıyla uzar */
export const heightOf = (w, phone, focus) => { if (!phone) return focus ? Math.round(Math.max(0.94, Math.min(1.12, w / 1180)) * (LANES.find((x) => x.id === focus).tracks.length > 1 ? 420 : 340)) : Math.round(Math.max(380, Math.min(620, w * 0.405))); if (!focus) return Math.round(w * 0.43 + 46); const l = LANES.find((x) => x.id === focus), n = pathsOf(l, true).line[0].stops.length - 1, k = Math.min(40, (w - 16) / 10.2); return Math.round(2.15 * n * SIN * k + 130) }
