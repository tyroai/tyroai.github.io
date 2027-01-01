// Bir geminin çizimdeki biçimi: sabit boyda sayı dizisi (kolay harmanlanır) ve ondan çıkan kırık çizgi.
import { DAY, dayStart } from "../state/time.js"

/** Dizinin adresleri: 12 an, 12 erken payı, 12 geç payı, sonra tekler */
const N = 12
export const AT = { load: 0, work: 1, bl: 2, g0: 3, g1: 4, m0: 5, m1: 6, notice: 7, in0: 8, in1: 9, done: 10, end: 11, lo: N, hi: 2 * N, due: 36, soFar: 37, total: 38, fg: 39, fs: 40, yL: 41, yA: 42, yB: 43, yE: 44, show: 45, th: 46 }
const SIZE = 47

/** Gemi + şeritleri → dizi. lane: { yL, yA, yB, yE, th } (th: bu satırda en kalın alev, px / dolar) */
export function shapeOf(s, lane, show = 1) {
  const v = new Float64Array(SIZE), sails = s.segs.filter((g) => g.kind === "sail"), berth = s.segs.find((g) => g.kind === "berthing"), last = s.segs[s.segs.length - 1]
  const t = [s.loadEta, s.ld, s.bl, sails[0]?.t1 ?? s.bl, sails[1]?.t0 ?? s.bl, sails[1]?.t1 ?? s.notice, sails[2]?.t0 ?? s.notice, s.notice, berth?.t0 ?? s.berthAt, berth?.t1 ?? s.berthAt, s.doneAt, last.t1]
  t.forEach((x, i) => { v[i] = x })
  for (const n of s.fan) for (let i = 0; i < N; i++) if (Math.abs(n.t - t[i]) < 1000) { v[AT.lo + i] = Math.max(0, n.t - n.lo); v[AT.hi + i] = Math.max(0, n.hi - n.t) }
  v[AT.due] = s.clock?.due ?? 0
  v[AT.soFar] = s.stage === "done" ? s.risk.settled : s.risk.soFar
  v[AT.total] = s.stage === "done" ? s.risk.settled : s.risk.total
  v[AT.fg] = s.way.gate.frac; v[AT.fs] = s.way.sea.frac
  for (const k of ["yL", "yA", "yB", "yE", "th"]) v[AT[k]] = lane[k]
  v[AT.show] = show
  return v
}
export function blend(a, b, p, out = new Float64Array(SIZE)) { for (let i = 0; i < SIZE; i++) out[i] = a[i] + (b[i] - a[i]) * p; return out }

const lerp = (a, b, t) => a + (b - a) * t
/** Dönüm noktaları [t, y]. q: -1…1 olasılık; şimdiden sonraki her an o kadar erkene ya da geçe kayar */
export function nodesOf(v, q = 0) {
  const t = (i) => v[i] + (q < 0 ? q * v[AT.lo + i] : q * v[AT.hi + i]), L = v[AT.yL], A = v[AT.yA], B = v[AT.yB], g = lerp(L, A, v[AT.fg]), m = lerp(L, A, v[AT.fs])
  return [[t(0), L], [t(2), L], [t(3), g], [t(4), g], [t(5), m], [t(6), m], [t(7), A], [t(8), A], [t(9), B], [t(10), B], [t(11), v[AT.yE]]]
}
/** t anında y */
export function yAt(nodes, t) {
  if (t <= nodes[0][0]) return nodes[0][1]
  for (let i = 1; i < nodes.length; i++) if (t <= nodes[i][0]) { const [a, ya] = nodes[i - 1], [b, yb] = nodes[i]; return b > a ? lerp(ya, yb, (t - a) / (b - a)) : yb }
  return nodes[nodes.length - 1][1]
}
/** Köşeleri yuvarlanmış yol: [x, y] noktaları. from/to: yalnız o aralık (t) */
export function trace(nodes, x, r = 9, from = -Infinity, to = Infinity, step = 0) {
  const P = []
  for (let i = 0; i < nodes.length; i++) {
    const [t, y] = nodes[i], prev = nodes[i - 1]
    if (prev && prev[0] < from && t > from) P.push([x(from), yAt(nodes, from)])
    if (t >= from && t <= to) { const px = x(t), l = P[P.length - 1]; if (!l || Math.abs(l[0] - px) + Math.abs(l[1] - y) > 0.4) P.push([px, y]) }
    if (prev && prev[0] < to && t > to) { P.push([x(to), yAt(nodes, to)]); break }
  }
  if (P.length < 3) return step ? fine(P, step) : P
  const out = [P[0]]
  for (let i = 1; i < P.length - 1; i++) {
    const [ax, ay] = P[i - 1], [bx, by] = P[i], [cx, cy] = P[i + 1], d1 = Math.hypot(bx - ax, by - ay), d2 = Math.hypot(cx - bx, cy - by)
    const k1 = Math.min(r, d1 / 2) / (d1 || 1), k2 = Math.min(r, d2 / 2) / (d2 || 1), sx = bx + (ax - bx) * k1, sy = by + (ay - by) * k1, ex = bx + (cx - bx) * k2, ey = by + (cy - by) * k2
    for (let q = 0; q <= 5; q++) { const u = q / 5, w = 1 - u; out.push([w * w * sx + 2 * w * u * bx + u * u * ex, w * w * sy + 2 * w * u * by + u * u * ey]) }
  }
  out.push(P[P.length - 1])
  return step ? fine(out, step) : out
}
/** Uzun düz parçaları böler: vuruş denetimi ve alev için eşit aralıklı noktalar */
function fine(P, step) {
  const out = P.length ? [P[0]] : []
  for (let i = 1; i < P.length; i++) {
    const [ax, ay] = P[i - 1], [bx, by] = P[i], n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / step))
    for (let q = 1; q <= n; q++) out.push([ax + ((bx - ax) * q) / n, ay + ((by - ay) * q) / n])
  }
  return out
}
export function draw(g, pts) { g.beginPath(); for (let i = 0; i < pts.length; i++) i ? g.lineTo(pts[i][0], pts[i][1]) : g.moveTo(pts[i][0], pts[i][1]) }

/** t anına dek yanan para: bugüne kadarki kayıtla plan sonuna kadarki toplam arasında */
export function burnedAt(v, t, now) {
  const due = v[AT.due], done = v[AT.done], total = v[AT.total], today = dayStart(now)
  if (!due || t <= due || !total) return 0
  const end = Math.min(t, done)
  if (due >= today || done <= today) return (total * (end - due)) / Math.max(DAY / 4, done - due)
  return end <= today ? (v[AT.soFar] * (end - due)) / (today - due) : v[AT.soFar] + ((total - v[AT.soFar]) * (end - today)) / Math.max(DAY / 4, done - today)
}
