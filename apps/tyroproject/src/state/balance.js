// Dengele: kabarmaları en az iplik taşıyarak çözer. Önce aynı işi yapabilen boş kişi, olmazsa birkaç hafta kaydırma.
import { derive } from "./derive.js"
import { MEMBER, TEAM } from "./build.js"
import { LAST, weekOfD } from "./calendar.js"
import { movable, moveSeg } from "./moves.js"

const weeks = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i)

/** Bir kabarma için en iyi taşıma: { id, part, pct?, to, by, gain, score } | null */
function bestMove(s, D, b) {
  let best = null
  const over = (w) => D.cell(b.p, w).over
  const offer = (m) => { if (m.gain > 8 && (!best || m.score > best.score)) best = m }
  for (const x of b.segs) {
    const part = movable(x, [Math.max(0, b.w0), b.w1])
    if (!part) continue
    const ws = weeks(...part), peak = Math.ceil(Math.max(...ws.map(over)) / 5) * 5, stone = D.stone(`${x.pr}-${x.k}`)
    for (const pct of new Set([x.pct, Math.min(x.pct, peak)])) {
      const gain = ws.reduce((z, w) => z + Math.min(over(w), pct), 0), split = pct < x.pct ? 14 : 0, weight = pct * ws.length * 0.12
      for (const t of TEAM) {
        const level = t.skills[x.skill] ?? 0
        if (t.id === b.p || !level) continue
        const spill = ws.reduce((z, w) => z + Math.max(0, pct - D.cell(t.id, w).room), 0)
        if (spill > 0) continue
        offer({ id: x.id, part, pct, to: t.id, by: 0, gain, score: gain - split - weight + level * 7 + (D.segsIn(x.pr).some((y) => y.p === t.id) ? 6 : 0) })
      }
      if (pct === x.pct) for (const by of [1, 2, 3, -1, -2]) {
        const to = ws.map((w) => w + by)
        if (to[0] < 0 || to.at(-1) > LAST || (stone && to.at(-1) > weekOfD(stone.d))) continue
        const spill = to.reduce((z, w) => z + Math.max(0, pct - D.cell(b.p, w).room - (ws.includes(w) ? pct : 0)), 0)
        if (spill > 0) continue
        offer({ id: x.id, part, pct, to: b.p, by, gain, score: gain - weight - Math.abs(by) * 9 })
      }
    }
  }
  return best
}
/**
 * balance(durum, { only: kişi, max }) → { state, moves: [{ id, pr, skill, from, to, by, part, pct, gain }], before, after (kabarma sayısı), left: çözülemeyen kabarmalar }
 */
export function balance(s, { only = null, max = 10 } = {}) {
  const first = derive(s).bulges().filter((b) => !only || b.p === only), moves = [], stuck = new Set()
  let cur = s
  while (moves.length < max) {
    const D = derive(cur), b = D.bulges().find((x) => (!only || x.p === only) && !stuck.has(x.id))
    if (!b) break
    const m = bestMove(cur, D, b)
    if (!m) { stuck.add(b.id); continue }
    const seg = D.seg(m.id)
    moves.push({ ...m, pr: seg.pr, skill: seg.skill, k: seg.k, from: seg.p })
    cur = moveSeg(cur, m.id, m)
  }
  const left = derive(cur).bulges().filter((b) => !only || b.p === only)
  return { state: cur, moves, before: first.length, after: left.length, left }
}
/** Bir parçayı devralabilecek en uygun kişi: { p, level, room } ya da null */
export function heir(s, id, part) {
  const D = derive(s), x = D.seg(id), r = x && movable(x, part)
  if (!r) return null
  return D.whoIsFree({ skill: x.skill, a: r[0], b: r[1], min: x.pct * 0.98, except: [x.p] }).filter((q) => q.min >= x.pct * 0.98)[0] ?? null
}
export const nameOf = (p) => MEMBER.get(p)?.first ?? "Açık"
