// D'nin zaman yüzü: kilometre taşları, bağlar, kopan yollar, zincir.
import { sum } from "@tyro/ui"
import { BONDS } from "./build.js"
import { SOON, TODAY_D, weekOfD } from "./calendar.js"
import { quantile, simulate } from "./forecast.js"
import { moveStone } from "./moves.js"

/** Kaç kez ileri atıldı (öne alınan söz kayma sayılmaz) */
export const slipsOf = (t) => t.trail.filter((x, i) => i && x.d > t.trail[i - 1].d).length
const endOf = (x) => x.w + x.n - 1
export function stoneSide(D, { memo, lazy }) {
  const { s } = D, raw = new Map(s.stones.map((t) => [t.id, t]))
  /**
   * Taş özeti: { id, pr, k, name, d, first (ilk söz), slips (kaç kez kaydı), slipDays, trail, done, p50, p80, late, tone,
   *   risk: kayabilir (önündeki 45 günde ve yetişmeme olasılığı yarıdan çok),
   *   before: [{ id, lag, room }], after: [...] } room: arada kalan fazla gün (eksi ise çakışma)
   */
  D.stone = memo((id) => {
    const t = raw.get(id)
    if (!t) return null
    const done = t.d < TODAY_D, a = done ? null : D.sim().get(id), p80 = a ? quantile(a, 0.8) : t.d, slips = slipsOf(t)
    let n = 0
    if (a) for (const x of a) if (x > t.d) n++
    const link = (b, other, sign) => ({ id: other, lag: b.lag, room: sign * (raw.get(other).d - t.d) - b.lag })
    const late = a ? n / a.length : 0
    return { ...t, w: weekOfD(t.d), first: t.trail[0].d, slips, slipDays: t.d - t.trail[0].d, done, p50: a ? quantile(a, 0.5) : t.d, p80, late, risk: !done && late > 0.5 && t.d <= TODAY_D + SOON, tone: done ? "off" : late > 0.5 ? "bad" : late > 0.3 || slips > 1 ? "warn" : "good", before: BONDS.filter((b) => b.to === id).map((b) => link(b, b.from, -1)), after: BONDS.filter((b) => b.from === id).map((b) => link(b, b.to, 1)) }
  })
  D.stones = lazy(() => s.stones.map((t) => D.stone(t.id)).sort((a, b) => a.d - b.d))
  /** Kayabilecek taşlar: rakam, süzgeç, bayrak, halka, menü ve Sor hep bu kümeyi okur */
  D.atRisk = lazy(() => D.stones().filter((t) => t.risk))
  D.bonds = lazy(() => BONDS.map((b) => ({ ...b, a: raw.get(b.from).d, b: raw.get(b.to).d, room: raw.get(b.to).d - raw.get(b.from).d - b.lag })))
  const bond = (b) => ({ ...b, room: raw.get(b.to).d - raw.get(b.from).d - b.lag })
  D.bondsTo = (pr) => BONDS.filter((b) => raw.get(b.to).pr === pr).map((b) => ({ ...bond(b), pr: raw.get(b.from).pr }))
  D.bondsFrom = (pr) => BONDS.filter((b) => raw.get(b.from).pr === pr).map((b) => ({ ...bond(b), pr: raw.get(b.to).pr }))
  /** Taş d gününe konursa kimler oynar: [{ id, from, to }] (ilki kendisi). Sürüklerken her karede çağrılabilir. */
  D.impact = (id, d) => moveStone(s, id, d).moved
  /** Projeye bağlı bütün projeler (dolaylı dahil) */
  D.downstream = memo((pr) => { const out = new Set(), go = (x) => { for (const b of BONDS) if (raw.get(b.from).pr === x) { const y = raw.get(b.to).pr; if (!out.has(y) && raw.get(b.to).d >= 0) { out.add(y); go(y) } } }; go(pr); return [...out] })
  /** Bitişi belirleyen zincir: sondan başa taş kimlikleri, en geç biten öncüle göre */
  D.chain = memo((pr) => {
    const out = []
    let t = D.stones().filter((x) => x.pr === pr).at(-1)
    while (t && out.length < 14) {
      out.unshift(t.id)
      const own = D.stones().filter((x) => x.pr === t.pr && x.k < t.k).at(-1), pre = [own, ...t.before.map((b) => D.stone(b.id))].filter((x) => x && !x.done)
      t = pre.sort((a, b) => b.p80 - a.p80)[0]
    }
    return out
  })
  /** Bugüne kadarki kaymalar, projeye göre: [{ stone, from, to, at, why }] */
  D.slipLog = lazy(() => s.stones.flatMap((t) => t.trail.slice(1).map((x, i) => ({ stone: t.id, pr: t.pr, from: t.trail[i].d, to: x.d, at: x.at, why: x.why }))).filter((x) => x.to > x.from).sort((a, b) => b.at - a.at))

  /**
   * İzin yüzünden kopan yol: izinli kişi aşamanın o haftalardaki işinin çoğunu tek başına taşıyorsa ve arkasında bekleyen varsa.
   * → [{ leave, p, pr, k, segs, w0, w1, share, days: aşamanın p80'i kaç gün geç, waits: bekleyenler [{ pr, stone, days }] }]
   */
  D.broken = lazy(() => {
    const out = []
    for (const l of s.leaves) {
      if (l.d1 < TODAY_D || l.d0 > 26 * 7) continue
      const w0 = weekOfD(l.d0), w1 = weekOfD(l.d1)
      for (const pr of new Set(D.segsOf(l.p).filter((x) => x.w <= w1 && endOf(x) >= w0 && D.awayOf(l.p, Math.max(w0, x.w)) > 0).map((x) => x.pr))) {
        const mine = D.segsOf(l.p).filter((x) => x.pr === pr && x.w <= w1 && endOf(x) >= w0), k = mine[0].k
        const all = D.segsIn(pr).filter((x) => x.k === k && x.w <= w1 && endOf(x) >= w0), share = sum(mine, (x) => x.pct) / sum(all, (x) => x.pct)
        if (share < 0.6 || l.d1 - l.d0 < 3 || !D.downstream(pr).length) continue
        const m = simulate({ ...s, leaves: s.leaves.filter((x) => x.id !== l.id) }, (p, w) => (p === l.p && w >= w0 && w <= w1 ? 0 : D.awayOf(p, w)))
        const last = (id) => [...m.keys()].filter((x) => x.slice(0, x.lastIndexOf("-")) === id).at(-1), delta = (key) => quantile(D.sim().get(key), 0.8) - quantile(m.get(key), 0.8), days = Math.max(delta(`${pr}-${k}`), delta(last(pr)))
        if (days < 3) continue
        out.push({ leave: l, p: l.p, pr, k, segs: mine.map((x) => x.id), w0, w1, share, days, waits: BONDS.filter((b) => raw.get(b.from).pr === pr && raw.get(b.from).k >= k && m.has(b.to)).map((b) => ({ pr: raw.get(b.to).pr, stone: b.to, days: delta(b.to) })).filter((x) => x.days >= 2).sort((a, b) => b.days - a.days) })
      }
    }
    return out.sort((a, b) => b.days - a.days)
  })
}
