// Tek hesap yeri: derive(durum) → D. Aynı durum için bir kez kurulur, ağır olanlar ilk sorulduğunda hesaplanır.
// Ekranlar yalnız D'yi okur; "ya olursa" için derive(başkaDurum) yeter.
import { holiday } from "@tyro/world"
import { hash, sum } from "@tyro/ui"
import { MEMBER, PROJECT, TEAM } from "./build.js"
import { FIRST, LAST, TODAY_D, WEEKS, at, dateAt, inRange, workDays } from "./calendar.js"
import { projectSide } from "./deriveProjects.js"
import { stoneSide } from "./deriveStones.js"

/** Kabarma eşiği: payın %2 üstü */
export const FULL = 1.02
/** "Yakın ufuk": bütün ekranlarda aynı pencere (bugünden 12 hafta) */
export const NEAR = 12

const memo = (f) => { const m = new Map(); return (k, ...r) => { if (!m.has(k)) m.set(k, f(k, ...r)); return m.get(k) } }
const lazy = (f) => { let v, on = false; return () => { if (!on) { v = f(); on = true } return v } }
const push = (m, k, x) => (m.has(k) ? m.get(k).push(x) : m.set(k, [x]))

function make(s) {
  const D = { s }
  const segById = new Map(s.segs.map((x) => [x.id, x])), byP = new Map(), byPr = new Map(), leavesBy = new Map()
  for (const x of s.segs) { push(byP, x.p, x); push(byPr, x.pr, x) }
  for (const l of s.leaves) push(leavesBy, l.p, l)
  D.seg = (id) => segById.get(id) ?? null
  D.segsOf = (p) => byP.get(p) ?? []
  D.segsIn = (pr) => byPr.get(pr) ?? []
  D.openSegs = () => byP.get(null) ?? []
  D.leavesOf = (p) => leavesBy.get(p) ?? []

  // ── Yük: kişi × hafta. load iş yüzdesi, away izin yüzdesi, v = (load + away) / pay
  const load = TEAM.map(() => new Float32Array(WEEKS)), away = TEAM.map(() => new Float32Array(WEEKS)), v = TEAM.map(() => new Float32Array(WEEKS))
  for (const x of s.segs) if (x.p) { const row = load[MEMBER.get(x.p).i]; for (let w = Math.max(FIRST, x.w), e = Math.min(LAST, x.w + x.n - 1); w <= e; w++) row[at(w)] += x.pct }
  const leaveShare = memo((key) => {
    const [p, W] = key.split("|"), w = +W, n = workDays(w)
    if (!n) return 0
    let c = 0
    for (let i = 0; i < 5; i++) if (!holiday(dateAt(w * 7 + i)) && D.leavesOf(p).some((l) => w * 7 + i >= l.d0 && w * 7 + i <= l.d1)) c++
    return c / n
  })
  const awayOf = (p, w) => { const ls = leavesBy.get(p); if (!ls || !ls.some((l) => l.d0 < w * 7 + 5 && l.d1 >= w * 7)) return 0; return leaveShare(`${p}|${w}`) * MEMBER.get(p).base }
  for (const t of TEAM) for (let k = 0; k < WEEKS; k++) { away[t.i][k] = awayOf(t.id, k + FIRST); v[t.i][k] = (load[t.i][k] + away[t.i][k]) / t.base }
  D.awayOf = awayOf
  /** Tek hücre: { load, away, base, v, room (boş yüzde), over (taşan yüzde), segs } */
  D.cell = (p, w) => {
    const t = MEMBER.get(p), k = at(w)
    if (!inRange(w)) return { load: 0, away: 0, base: t.base, v: 0, room: t.base, over: 0, segs: [] }
    const used = load[t.i][k] + away[t.i][k]
    return { load: load[t.i][k], away: away[t.i][k], base: t.base, v: v[t.i][k], room: Math.max(0, t.base - used), over: Math.max(0, used - t.base), segs: D.segsOf(p).filter((x) => w >= x.w && w < x.w + x.n) }
  }
  /** Doluluk satırı (Float32Array, sıra at(w)); 1 = tam dolu */
  D.fill = (p) => v[MEMBER.get(p).i]
  /** Aralıktaki en dar boşluk ve ortalama boşluk (yüzde) */
  D.room = (p, a, b = a) => { const t = MEMBER.get(p); let lo = 1e9, z = 0; for (let w = a; w <= b; w++) { const r = Math.max(0, t.base - load[t.i][at(w)] - away[t.i][at(w)]); lo = Math.min(lo, r); z += r } return { min: lo, avg: z / (b - a + 1) } }

  // ── Kabarmalar: kişinin payını aştığı kesintisiz haftalar
  const bulgesOf = memo((p) => {
    const row = D.fill(p), t = MEMBER.get(p), out = []
    let cur = null
    for (let w = FIRST; w <= LAST + 1; w++) {
      const hot = w <= LAST && row[at(w)] > FULL
      if (hot) { cur ??= { id: `${p}@${w}`, p, w0: w, w1: w, peak: 0, peakW: w, over: 0 }; cur.w1 = w; cur.over += (row[at(w)] - 1) * t.base; if (row[at(w)] > cur.peak + 1e-4) { cur.peak = row[at(w)]; cur.peakW = w } } else if (cur) { cur.weeks = cur.w1 - cur.w0 + 1; cur.segs = D.segsOf(p).filter((x) => x.w <= cur.w1 && x.w + x.n > cur.w0); out.push(cur); cur = null }
    }
    return out
  })
  D.bulgesOf = bulgesOf
  const ahead = lazy(() => TEAM.flatMap((t) => bulgesOf(t.id)).filter((b) => b.w1 >= 0).sort((a, b) => b.over - a.over || a.w0 - b.w0))
  /** Bugünden sonraki kabarmalar, ağırdan hafife */
  D.bulges = ahead
  D.overTotal = lazy(() => { let z = 0; for (const t of TEAM) for (let w = 0; w <= LAST; w++) z += Math.max(0, load[t.i][at(w)] + away[t.i][at(w)] - t.base); return z })
  /** Doluluk oranı: seçili kişiler, hafta aralığı */
  D.occupancy = (a = 0, b = NEAR - 1, ids = null) => { let u = 0, c = 0; for (const t of TEAM) if (!ids || ids.includes(t.id)) for (let w = a; w <= b; w++) { u += Math.min(t.base, load[t.i][at(w)] + away[t.i][at(w)]); c += t.base } return u / c }

  // ── İpliğin yolu: her parça, projenin önceki parçasından gelir (dokuma buradan geçer)
  D.hops = memo((pr) => {
    const list = [...D.segsIn(pr)].filter((x) => x.p).sort((a, b) => a.w - b.w || b.pct - a.pct), out = []
    list.forEach((x, i) => {
      const prev = list.slice(0, i).filter((y) => y.w < x.w || y.pct >= x.pct)
      if (!prev.length) return
      const self = prev.find((y) => y.p === x.p && y.w + y.n === x.w)
      const src = self ?? prev.sort((a, b) => Math.abs(a.w + a.n - x.w) - Math.abs(b.w + b.n - x.w) || b.pct - a.pct)[0]
      out.push({ from: src.id, to: x.id, w: Math.min(Math.max(src.w + 1, x.w), src.w + src.n), p0: src.p, p1: x.p, pct: Math.min(src.pct, x.pct) })
    })
    return out
  })

  // ── Kişi özeti
  D.person = memo((id) => {
    const t = MEMBER.get(id)
    if (!t) return null
    const segs = D.segsOf(id), live = segs.filter((x) => x.w + x.n > 0), near = Array.from({ length: NEAR }, (_, w) => D.fill(id)[at(w)])
    const prs = [...new Set(live.map((x) => x.pr))].map((pr) => { const xs = live.filter((x) => x.pr === pr); return { pr, w0: Math.min(...xs.map((x) => x.w)), w1: Math.max(...xs.map((x) => x.w + x.n - 1)), pct: Math.max(...xs.map((x) => x.pct)), hours: sum(xs, (x) => D.hours(x, 0)) } }).sort((a, b) => a.w0 - b.w0 || b.pct - a.pct)
    const bulges = bulgesOf(id).filter((b) => b.w1 >= 0), next = bulges[0] ?? null
    return { ...t, now: near[0], near, occupancy: D.occupancy(0, NEAR - 1, [id]), room: D.room(id, 0, NEAR - 1).avg, projects: prs, past: [...new Set(segs.filter((x) => x.w + x.n <= 0).map((x) => x.pr))], bulges, squeeze: next, leaves: D.leavesOf(id).filter((l) => l.d1 >= 0).sort((a, b) => a.d0 - b.d0), tasks: s.tasks.filter((k) => k.p === id && !D.taskDone(k)).sort((a, b) => a.d - b.d), tone: next ? (next.peak >= 1.2 ? "bad" : "warn") : near.every((x) => x < 0.5) ? "off" : "good" }
  })
  D.people = lazy(() => TEAM.map((t) => D.person(t.id)))
  /** Kim boş: { skill, a, b (hafta), min (gereken yüzde) } → en boştan sıkışığa [{ p, room, min, level, near }] */
  D.whoIsFree = ({ skill = null, a = 0, b = 3, min = 20, except = [] } = {}) => TEAM
    .filter((t) => (!skill || t.skills[skill]) && !except.includes(t.id)).map((t) => { const r = D.room(t.id, a, b); return { p: t.id, room: r.avg, min: r.min, level: skill ? t.skills[skill] : 0 } })
    .filter((x) => x.room >= min).sort((x, y) => (skill ? y.level - x.level : 0) || y.room - x.room)

  /** Parçanın saati; from: bu haftadan sonrası */
  D.hours = (x, from = -99) => { let h = 0; for (let w = Math.max(x.w, from); w < x.w + x.n; w++) h += x.pct * 0.4 * (workDays(w) / 5); return h }
  D.taskDone = (t) => s.done[t.id] ?? t.d < -2
  /** Görevin adımı: yapilacak | suruyor | kontrol | bitti. Elle taşınmadıysa son güne yakınlığından gelir */
  D.taskStep = (t) => (D.taskDone(t) ? "bitti" : s.step[t.id] ?? (t.d > 17 ? "yapilacak" : hash(t.id) % 4 === 0 && t.d < 8 ? "kontrol" : "suruyor"))
  /** Kontrol listesi: elle işaretlenmediyse görevin adımından gelir */
  D.taskChecks = (t) => { const n = { yapilacak: 0, suruyor: 1, kontrol: 2, bitti: 3 }[D.taskStep(t)]; return [0, 1, 2].map((i) => s.check?.[t.id]?.[i] ?? i < n) }
  /** Bütün görevler, son güne göre: { …, done, step, late, name, prName, who } */
  D.tasks = lazy(() => s.tasks.map((t) => { const done = D.taskDone(t); return { ...t, done, step: D.taskStep(t), late: !done && t.d < TODAY_D, prName: PROJECT.get(t.pr).name, who: MEMBER.get(t.p)?.name ?? "Sahipsiz" } }).sort((a, b) => a.d - b.d))
  projectSide(D, { memo, lazy })
  stoneSide(D, { memo, lazy })
  return D
}
const cache = new WeakMap()
export function derive(s) {
  let d = cache.get(s)
  if (!d) cache.set(s, (d = make(s)))
  return d
}
