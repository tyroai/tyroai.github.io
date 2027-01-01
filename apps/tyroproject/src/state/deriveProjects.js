// D'nin proje yüzü: bitiş tahmini, ilerleme, bütçe, risk, kapasite açığı.
import { clamp, sum } from "@tyro/ui"
import { INITIAL, MEMBER, PORTFOLIO, PROJECT, TEAM } from "./build.js"
import { FIRST, LAST, REST, TODAY_D, weekOfD } from "./calendar.js"
import { derive, NEAR } from "./derive.js"
import { quantile, simulate } from "./forecast.js"
import { shiftProject } from "./moves.js"
import { slipsOf } from "./deriveStones.js"

const endOf = (x) => x.w + x.n - 1
/** Haftanın geçmiş payı: 1 geçti, 0 gelmedi */
const passed = (w) => (w < 0 ? 1 : w > 0 ? 0 : 1 - REST)

export function projectSide(D, { memo, lazy }) {
  const { s } = D
  D.sim = lazy(() => simulate(s, D.awayOf))
  const stonesIn = memo((pr) => s.stones.filter((t) => t.pr === pr).sort((a, b) => a.k - b.k))
  /** Bitiş tahmini (gün sırası): { p50, p80, p90, late: geç kalma olasılığı, end: planın sözü, slip: p80 - söz, all } · bitmişse { done: true } */
  D.finish = memo((pr) => {
    const end = stonesIn(pr).at(-1).d, keys = [...D.sim().keys()].filter((k) => PROJECT.get(pr) && k.slice(0, k.lastIndexOf("-")) === pr), all = D.sim().get(keys.at(-1))
    if (end < 0 || !all) return { done: true, end, p50: end, p80: end, p90: end, late: 0, slip: 0, all: null }
    let n = 0
    for (const x of all) if (x > end) n++
    const p80 = quantile(all, 0.8)
    return { done: false, end, p50: quantile(all, 0.5), p80, p90: quantile(all, 0.9), late: n / all.length, slip: p80 - end, all }
  })
  /** Bitiş neden bu tarihte: sırayla eklenen etkiler, gün cinsinden (toplamı p80 - söz) */
  D.whyFinish = memo((pr) => {
    const f = D.finish(pr)
    if (f.done) return []
    const run = (o) => { const m = simulate(s, D.awayOf, o), k = [...m.keys()].filter((x) => x.slice(0, x.lastIndexOf("-")) === pr).at(-1); return quantile(m.get(k), 0.8) }
    const calm = run({ calm: true, noLimit: true, noBond: true }), luck = run({ noLimit: true, noBond: true }), bond = run({ noLimit: true }), full = run({ noLeave: true })
    return [{ id: "is", label: "Kalan iş", days: calm - f.end }, { id: "belirsizlik", label: "Belirsizlik", days: luck - calm }, { id: "bag", label: "Bağlı projeler", days: bond - luck }, { id: "kapasite", label: "Dolu kişiler", days: full - bond }, { id: "izin", label: "İzinler", days: f.p80 - full }]
  })

  // ── Bütçe: iç emek (saat × ücret) + satın alma. Tavan, ilk planın maliyetinden gelir.
  const labour = (pr, w) => sum(D.segsIn(pr), (x) => (x.p && w >= x.w && w <= endOf(x) ? D.hours({ ...x, w, n: 1 }) * MEMBER.get(x.p).rate : !x.p && w >= x.w && w <= endOf(x) ? D.hours({ ...x, w, n: 1 }) * 1400 : 0))
  const buysOf = (pr) => PROJECT.get(pr).buys.map(([w, k, name]) => ({ w: w < 0 ? w : w + (s.slide[pr] ?? 0), v: k * 1000, name }))
  const flow = memo((pr) => { const P = PROJECT.get(pr), xs = D.segsIn(pr), buys = buysOf(pr), a = Math.min(...xs.map((x) => x.w), ...buys.map((b) => b.w)), b = Math.max(...xs.map(endOf), ...buys.map((x) => x.w)); return Array.from({ length: b - a + 1 }, (_, i) => { const w = a + i, work = labour(pr, w), buy = sum(buys.filter((x) => x.w === w), (x) => x.v); return { w, plan: work + buy, real: work * P.burn + buy } }) })
  D.flow = flow
  /** Onaylanan tavan: her zaman ilk planın maliyetinden */
  D.cap = memo((pr) => (s === INITIAL ? Math.round((sum(flow(pr), (x) => x.plan) * PROJECT.get(pr).margin) / 25e3) * 25e3 : derive(INITIAL).cap(pr)))
  /** { cap: tavan, spent, ahead, eac: bitişte beklenen, over: eac - cap, bust: tavan aşıldı mı (binde beşe kadar fark sayılmaz), ratio: eac/cap, weeks: [{ w, plan, spent|null, ahead|null }] birikimli, buys } */
  D.budget = memo((pr) => {
    const P = PROJECT.get(pr), cap = D.cap(pr)
    const f = D.finish(pr), rows = flow(pr), debt = f.done ? 0 : P.debt
    let plan = 0, spent = 0, ahead = 0
    const plan0 = s === INITIAL ? rows : derive(INITIAL).flow(pr), planAt = new Map(plan0.map((x) => [x.w, x.plan]))
    const from = Math.min(rows[0].w, plan0[0].w), to = Math.max(rows.at(-1).w, plan0.at(-1).w), real = new Map(rows.map((x) => [x.w, x])), weeks = []
    for (let w = from; w <= to; w++) {
      plan += planAt.get(w) ?? 0
      const x = real.get(w), part = passed(w)
      spent += (x?.real ?? 0) * part; ahead += (x?.plan ?? 0) * (1 - part) * (1 + debt)
      weeks.push({ w, plan, spent: w <= 0 ? spent : null, ahead: w >= 0 ? spent + ahead : null })
    }
    return { cap, spent, ahead, eac: spent + ahead, over: spent + ahead - cap, bust: spent + ahead > cap * 1.005, ratio: (spent + ahead) / cap, used: spent / cap, weeks, buys: buysOf(pr) }
  })

  /**
   * Açık iplik (kimseye verilmemiş iş) için beceri havuzunda yer var mı?
   * → { skill, w0, w1, need, room: [haftalık], short (açık, yüzde-hafta), ratio, best: açığı kapatan en kısa kaydırma ya da null, pool } | null
   */
  D.gap = memo((pr) => {
    const open = D.segsIn(pr).filter((x) => !x.p && endOf(x) >= 0)
    if (!open.length) return null
    const shortAt = (x, by) => { let z = 0; const pool = TEAM.filter((t) => t.skills[x.skill] >= 2), room = []; for (let w = x.w + by; w <= endOf(x) + by; w++) { const r = w > LAST ? 0 : sum(pool, (t) => D.room(t.id, w).min); room.push(r); z += Math.max(0, x.pct - r) } return { z, room, pool } }
    const worst = open.map((x) => ({ x, ...shortAt(x, 0) })).sort((a, b) => b.z - a.z)[0], need = worst.x.pct * worst.x.n
    let best = null
    for (let by = 0; by <= 14 && best == null; by++) if (open.every((x) => shortAt(x, by).z <= 0.06 * x.pct * x.n)) best = by
    return { pr, seg: worst.x.id, skill: worst.x.skill, w0: worst.x.w, w1: endOf(worst.x), pct: worst.x.pct, need, room: worst.room, short: worst.z, ratio: worst.z / need, best, pool: worst.pool.map((t) => t.id) }
  })
  /** Açığı kapatan kaydırılmış plan */
  D.gapFix = (pr) => { const g = D.gap(pr); return g?.best ? shiftProject(s, pr, g.best, "Kapasite bekleniyor") : null }

  /** Risk 0..1 ve parçaları (ağırlıklı): geç kalma, dolu ekip, kayan taş, bütçe, açık iplik */
  D.risk = memo((pr) => {
    const f = D.finish(pr)
    if (f.done) return { v: 0, tone: "good", parts: [] }
    const crew = [...new Set(D.segsIn(pr).filter((x) => x.p && endOf(x) >= 0).map((x) => x.p))], hot = crew.filter((p) => D.bulgesOf(p).some((b) => b.w1 >= 0 && b.segs.some((x) => x.pr === pr && x.w <= b.w1 && endOf(x) >= Math.max(0, b.w0))))
    const slips = sum(stonesIn(pr).filter((t) => t.d >= TODAY_D), slipsOf), b = D.budget(pr), g = D.gap(pr)
    const parts = [
      { id: "gec", label: "Geç kalma", weight: 0.5, x: f.late, text: f.late }, { id: "ekip", label: "Sıkışan ekip", weight: 0.16, x: crew.length ? clamp((hot.length / crew.length) * 2, 0, 1) : 0, text: hot.length, people: hot },
      { id: "kayma", label: "Kayan taş", weight: 0.12, x: clamp(slips / 3, 0, 1), text: slips }, { id: "butce", label: "Bütçe", weight: 0.12, x: clamp((b.ratio - 0.92) / 0.2, 0, 1), text: b.ratio }, { id: "acik", label: "Açık iş", weight: 0.1, x: g ? clamp(g.ratio * 3, 0, 1) : 0, text: g?.ratio ?? 0 },
    ].map((p) => ({ ...p, v: p.x * p.weight }))
    const v = sum(parts, (p) => p.v)
    return { v, tone: v < 0.25 ? "good" : v < 0.42 ? "warn" : "bad", parts }
  })

  /** Projenin tam özeti: bütün ekranlar bunu okur */
  D.project = memo((id) => {
    const P = PROJECT.get(id)
    if (!P) return null
    const segs = D.segsIn(id), stones = stonesIn(id), finish = D.finish(id), w0 = Math.min(...segs.map((x) => x.w)), end = stones.at(-1).d
    const hours = sum(segs, (x) => D.hours(x)), past = sum(segs, (x) => { let h = 0; for (let w = x.w; w <= Math.min(0, endOf(x)); w++) h += D.hours({ ...x, w, n: 1 }) * passed(w); return h })
    const state = finish.done ? "bitti" : w0 > 0 ? "sirada" : "suruyor", planned = past / hours
    const who = [...new Set(segs.filter((x) => x.p).map((x) => x.p))].map((p) => { const xs = segs.filter((x) => x.p === p); return { p, hours: sum(xs, (x) => D.hours(x)), ahead: sum(xs, (x) => D.hours(x, 0)), pct: Math.max(...xs.map((x) => x.pct)), w0: Math.min(...xs.map((x) => x.w)), w1: Math.max(...xs.map(endOf)), now: xs.some((x) => x.w <= 0 && endOf(x) >= 0) } }).sort((a, b) => b.hours - a.hours)
    const tasks = s.tasks.filter((t) => t.pr === id).map((t) => ({ ...t, done: D.taskDone(t), late: !D.taskDone(t) && t.d < TODAY_D }))
    const risk = D.risk(id), cur = segs.filter((x) => x.w <= 0 && endOf(x) >= 0).map((x) => x.k)
    return { ...P, state, w0, w1: Math.max(...segs.map(endOf), weekOfD(end)), start: w0 * 7, end, hours, planned, progress: finish.done ? 1 : planned * (1 - P.debt * (1 - planned)), phase: finish.done ? 4 : cur.length ? Math.min(...cur) : 0, team: who, crewNow: who.filter((x) => x.now), stones, next: stones.find((t) => t.d >= TODAY_D) ?? null, tasks, tasksDone: tasks.filter((t) => t.done).length, finish, budget: D.budget(id), risk, tone: finish.done ? "off" : risk.tone, gap: D.gap(id), before: D.bondsTo(id), after: D.bondsFrom(id) }
  })
  D.projects = lazy(() => PORTFOLIO.map((p) => D.project(p.id)))
  D.live = lazy(() => D.projects().filter((p) => p.state !== "bitti"))
  /** Bütün ekranların başlık rakamları */
  D.totals = lazy(() => {
    const live = D.live(), b = D.bulges(), next = D.stones().filter((t) => !t.done)
    return {
      active: live.filter((p) => p.state === "suruyor").length, waiting: live.filter((p) => p.state === "sirada").length, done: D.projects().length - live.length, people: TEAM.length,
      occupancy: D.occupancy(0, NEAR - 1), squeezed: new Set(b.map((x) => x.p)).size, bulges: b.length, overWeeks: sum(b, (x) => x.w1 - Math.max(0, x.w0) + 1), freeHours: sum(TEAM, (t) => D.room(t.id, 0, NEAR - 1).avg) * NEAR * 0.4,
      late: live.filter((p) => p.finish.late > 0.5).length, risky: live.filter((p) => p.tone === "bad").length, cap: sum(live, (p) => p.budget.cap), spent: sum(live, (p) => p.budget.spent), eac: sum(live, (p) => p.budget.eac),
      stones30: next.filter((t) => t.d <= TODAY_D + 30).length, slipped: next.filter((t) => t.slips > 0).length, open: D.openSegs().filter((x) => endOf(x) >= 0).length,
    }
  })
  D.span = [FIRST, LAST]
}
