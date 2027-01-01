// Ticaret hatları: sevkiyatların hangi hatta, hatta nerede olduğu; hattın özeti ve çizim yolları. Çizim bilmez (three da React da yok).
// Plan düzlemi: x sağa, z aşağı. Harita elle yerleştirilmiş bir metro şemasıdır: batı solda, kuzey üstte, Türkiye ortada.
import { spot } from "../map/geo.js"
import { slipping, planned } from "../views/parts.jsx"
import { tx } from "../state/words.js"

/** Türkiye'deki çıkış yerleri tek duraktır */
const HOME = { Derince: 1, İzmir: 1, İstanbul: 1 }
export const stopId = (place) => (HOME[place] ? "ev" : place)
export const stopName = (id) => (id === "ev" ? "Türkiye" : id)

/**
 * Hatlar. tracks: her biri bir kol; [durak, x, z] durak, [x, z] köşe. İlk kol ana koldur, ötekiler onun bir durağından ayrılır.
 * ad: haritada hat adının yeri [x, z] · yan: durak adı üstte (u) ya da altta (d) · yon: tek durak için yan
 */
const MAP = {
  asya: { name: ["Asya hattı", "Asia lane"], color: ["#1577e0", "#4aa3ff"], yan: "d", yon: { Busan: "u" }, ad: [6.9, 2.1, "u"], sea: true, tracks: [[["ev", 0, 0.7], [1.75, 0.7], [3.15, 2.1], ["Karachi", 4.5, 2.1], ["Kandla", 5.9, 2.1], ["Port Klang", 7.7, 2.1], ["Laem Chabang", 9.5, 2.1], ["Hai Phong", 11.1, 2.1], ["Manila", 12.9, 2.1], [14, 2.1], [14.8, 1.3], ["Busan", 14.8, -0.4]]] },
  atlantik: { name: ["Atlantik hattı", "Atlantic lane"], color: ["#0e9c8c", "#2cc9b6"], yan: "d", ad: [-7.9, 2.1, "u"], sea: true, tracks: [[["ev", 0, 0.7], [-1.75, 0.7], [-3.15, 2.1], ["Valencia", -4.9, 2.1], [-11.5, 2.1], [-12.54, 3.14], ["Savannah", -12.54, 3.9], ["Callao", -12.54, 5.8]]] },
  afrika: { name: ["Afrika hattı", "Africa lane"], color: ["#ee8414", "#ffa647"], yan: "d", ad: [-7.2, 5.8, "u"], sea: true, tracks: [[["Casablanca", -9.4, 5.8], ["Walvis Bay", -5.2, 5.8], ["Cape Town", -1.4, 5.8], ["Richards Bay", 2.1, 5.8], ["Karachi", 5.7, 5.8], ["Kandla", 8.6, 5.8], ["Cebu", 12.9, 5.8]], [["Richards Bay", 2.1, 5.8], [0.8, 4.5], ["ev", 0.8, 0.7]]] },
  kuzey: { name: ["Kuzey hattı", "North lane"], color: ["#6f9a12", "#a5cf3f"], yan: "u", ad: [-3.1, -5.7, "d"], sea: true, tracks: [[["Callao", -12.2, 5.8], ["Savannah", -12.2, 3.9], [-12.2, -4], [-10.5, -5.7], ["Waterford", -9, -5.7], ["Liverpool", -7.3, -5.7], ["Aalborg", -5.3, -5.7], ["Gdańsk", -3.3, -5.7], ["Riga", -1.7, -5.7]]] },
  kara: { name: ["Kara yolu", "Road"], color: ["#7a4fe0", "#a98bff"], yan: "u", ad: [-9.9, -3, "d"], modes: ["truck"], tracks: [[["Leeds", -10.9, -3], ["Calais", -9.2, -3], ["Poznań", -7.5, -3], ["Łódź", -6.1, -3], [-5.2, -3], [-3.1, -0.9], ["Kapıkule", -2.4, -0.9], ["ev", 0, -0.9]], [["Kapıkule", -2.4, -0.9], ["Genoa", -7, -0.9]]] },
  demir: { name: ["Demir yolu", "Rail"], color: ["#44546a", "#b3c0d0"], yan: "d", yon: { Poznań: "u" }, ad: [8.9, -3.04, "u"], modes: ["rail"], tracks: [[["Poznań", -7.5, -3.34], [-5.06, -3.34], [-2.96, -1.24], ["Kapıkule", -2.4, -1.24], ["ev", 0, -1.24], [1.75, -1.24], [3.55, -3.04], ["Kars", 5.2, -3.04], ["Xi'an", 12.9, -3.04]]] },
  hava: { name: ["Hava yolu", "Air"], color: ["#d2498a", "#ff85bb"], yan: "u", yon: { "Cape Town": "d" }, ad: [5.2, -5.7, "u"], modes: ["air"], tracks: [[["Cape Town", -1.4, 5.8], [-1.4, 2.5], [0, 1.1], ["ev", 0, 0], [0, -4], [1.7, -5.7], ["Manila", 9, -5.7], ["Incheon", 12.9, -5.7]]] },
}
export const LANES = Object.entries(MAP).map(([id, l]) => ({ id, ...l, stops: [...new Set(l.tracks.flat().filter((p) => p.length === 3).map((p) => p[0]))] }))
export const laneName = (l) => tx(...l.name)
/** Hattın iki ucu: "Türkiye – Busan" */
export const endsOf = (l) => { const t = l.tracks[0].filter((p) => p.length === 3); return [t[0][0], t[t.length - 1][0]].map(stopName) }

/** Sevkiyatın hattı: karada ve havada türü, denizde iki ucunu da taşıyan hat */
export function laneOf(s) {
  const a = stopId(s.from), b = stopId(s.to), own = (l) => l.stops.includes(a) && l.stops.includes(b)
  return LANES.find((l) => (l.modes ? l.modes.includes(s.mode) : l.sea && (s.mode === "ship" || s.mode === "box")) && own(l)) ?? LANES.find(own) ?? null
}

// ── Hattın özeti ──
/** [{ lane, ships, live, go, held, plan, tons, risk, perDay, onTime, pl }] · yanan para önce, sonra kalabalık olan */
export function readLanes(ships) {
  const m = new Map(LANES.map((l) => [l.id, []]))
  for (const s of ships) { const l = laneOf(s); if (l) m.get(l.id).push(s) }
  const sum = (a, f) => a.reduce((n, s) => n + (f(s) || 0), 0)
  return LANES.map((lane) => {
    const all = m.get(lane.id), live = all.filter((s) => s.stage !== "done")
    return { lane, ships: all, live, go: live.filter((s) => s.stage === "sea"), held: live.filter((s) => ["wait", "berth", "load"].includes(s.stage)), plan: live.filter(planned), tons: sum(live, (s) => s.tons), risk: sum(live, (s) => s.risk.total), perDay: sum(live, (s) => s.risk.perDay), onTime: live.filter((s) => !slipping(s)).length, pl: sum(live, (s) => s.pl?.atPlan) }
  }).filter((x) => x.ships.length).sort((a, b) => b.risk - a.risk || b.live.length - a.live.length)
}

// ── Yol: duraklar arası eşit sayıda örnek; harita ile düz hat arasında örnek örneğe geçilir ──
const N = 26, TURN = 0.95
/** Köşeleri yuvarlatıp durak durak örnekler → { p: [[x, z]…], stops: [{ id, i }] } */
function trace(list) {
  const pts = [], marks = []
  list.forEach((v, k) => {
    const stop = v.length === 3, [x, z] = stop ? v.slice(1) : v
    if (stop || k === 0 || k === list.length - 1) { pts.push([x, z]); if (stop) marks.push([v[0], pts.length - 1]); return }
    const at = (o) => { const [a, b] = o.length === 3 ? o.slice(1) : o, d = Math.hypot(a - x, b - z), r = Math.min(TURN, d * 0.48); return [x + ((a - x) / d) * r, z + ((b - z) / d) * r] }
    const A = at(list[k - 1]), B = at(list[k + 1])
    for (let t = 0; t <= 8; t++) { const q = t / 8, u = 1 - q; pts.push([u * u * A[0] + 2 * u * q * x + q * q * B[0], u * u * A[1] + 2 * u * q * z + q * q * B[1]]) }
  })
  const p = [], stops = []
  marks.forEach(([id, i], k) => {
    if (!k) { p.push(pts[i]); stops.push({ id, i: 0 }); return }
    const from = marks[k - 1][1], seg = pts.slice(from, i + 1), L = [0]
    for (let j = 1; j < seg.length; j++) L.push(L[j - 1] + Math.hypot(seg[j][0] - seg[j - 1][0], seg[j][1] - seg[j - 1][1]))
    for (let n = 1, j = 1; n <= N; n++) { const want = (L[L.length - 1] * n) / N; while (j < L.length - 1 && L[j] < want) j++; const f = (want - L[j - 1]) / (L[j] - L[j - 1] || 1); p.push([seg[j - 1][0] + (seg[j][0] - seg[j - 1][0]) * f, seg[j - 1][1] + (seg[j][1] - seg[j - 1][1]) * f]) }
    stops.push({ id, i: p.length - 1 })
  })
  return { p, stops }
}
/** Tek hat açıkken: ana kol düz bir çizgi, kollar altında. tall: telefonda yukarıdan aşağı */
function straight(l, tall) {
  const ids = (t) => t.filter((p) => p.length === 3).map((p) => p[0]), main = ids(l.tracks[0]), span = tall ? 2.15 * (main.length - 1) : Math.min(26, 5.4 * (main.length - 1)), at = {}, put = (a, b) => (tall ? [b - 1.6, a] : [a, b])
  main.forEach((id, k) => { at[id] = -span / 2 + (span * k) / (main.length - 1) })
  return l.tracks.map((t, n) => {
    if (!n) return trace(main.map((id) => [id, ...put(at[id], 0)]))
    const [fork, ...rest] = ids(t), x = at[fork], way = (MAP[l.id].tracks[n].at(-1)[1] ?? 0) < (MAP[l.id].tracks[n][0][1] ?? 0) ? -1 : 1, gap = span / (main.length - 1)
    return trace([[fork, ...put(x, 0)], put(x + way * 0.5, 0.5), put(x + way * 2.1, 2.1), ...rest.map((id, k) => [id, ...put(x + way * gap * (k + 1.15), 2.1)])])
  })
}
const memo = new Map()
/** { map: [kol], line: [kol] }: aynı kolun iki hâlinde örnek sayısı aynıdır */
export function pathsOf(l, tall = false) { const k = `${l.id}${tall ? "-" : ""}`; if (!memo.has(k)) memo.set(k, { map: l.tracks.map(trace), line: straight(l, tall) }); return memo.get(k) }

/** Sevkiyatın hattaki yeri → { k: kol, i: örnek (kesirli), dir: ±1, stage } ya da null (biten iş) */
export function seatOf(s, l, now) {
  const q = spot(s, null, now, 1); if (!q || q.stage === "done") return null
  const a = stopId(s.from), b = stopId(s.to), T = pathsOf(l).map, has = (t, id) => t.stops.find((x) => x.id === id)
  const k = T.findIndex((t) => has(t, a) && has(t, b)), one = k >= 0 ? k : T.findIndex((t) => has(t, a) || has(t, b))
  const t = T[one], A = has(t, a)?.i ?? t.stops[0].i, B = has(t, b)?.i ?? t.stops[0].i, here = has(t, stopId(s.at))?.i, dir = B >= A ? 1 : -1
  if (q.stage === "sea") return { k: one, i: A + (B - A) * Math.min(0.94, Math.max(0.06, q.f)), dir, stage: "sea" }
  return { k: one, i: q.stage === "wait" || q.stage === "berth" ? here ?? B : A, dir, stage: q.stage }
}
