// TYRO'nun bulguları: hepsi satırlardan hesaplanır, kanıtı yoksa null döner. Işık metni ve düğmesi insights.jsx'te.
import { LAST } from "../data/time.js"
import { HORIZON } from "../data/catalog.js"
import { dealers } from "./dealers.js"
import { candidates, hollows } from "./growth.js"
import { oddPayouts } from "./payouts.js"
import { clusters, renewals, SWELL, swellsOf } from "./renewals.js"
import { memo } from "./store.js"

/** Bu hafta başlayan en değerli öbek, denizdeki rozetin aynısı; çoğu hatırlatılmışsa sıradaki: { dealer, name, n, amount, risk, from, to, ids, todo } (todo: henüz hatırlatılmamışlar) */
export const riskCluster = memo(() => {
  const fresh = (s) => s.items.filter((r) => !r.reminded), s = swellsOf(renewals()).find((x) => x.from <= 7 && x.risk >= SWELL && fresh(x).length > x.items.length / 2)
  return s ? { dealer: s.lane, name: s.items[0].dealerName, n: s.items.length, amount: s.amount, risk: s.risk, from: s.from, to: s.to, ids: s.items.map((r) => r.id), todo: fresh(s).map((r) => r.id) } : null
})
/** Nabzı düşen bayi: son 90 günde satışı ve yenilemesi birlikte en çok gerileyen: { …bayi, drop, salesDrop } (yaklaşan ziyareti yoksa) */
export const fading = memo(() => dealers().filter((d) => d.live >= 25 && d.fresh90Was >= 5 && d.breathDelta != null && !d.plans.some((v) => v.day >= 0)).map((d) => {
  const salesDrop = 1 - d.fresh90 / d.fresh90Was
  return { ...d, salesDrop, drop: (Math.max(0, salesDrop) * 0.6 + Math.max(0, -d.breathDelta) * 2 + Math.max(0, -(d.growth ?? 0)) * 2) * Math.sqrt(d.live) }
}).filter((d) => d.salesDrop > 0.2 && d.growth < 0).sort((a, b) => b.drop - a.drop)[0] ?? null)
/** Potansiyeli en yüksek boş il ve oraya en uygun aday: { province, candidate } */
export const bestGap = memo(() => {
  for (const p of hollows().slice(0, 6)) { const c = candidates().filter((x) => x.plate === p.plate && x.fit.score >= 60)[0]; if (c) return { province: p, candidate: c } }
  return null
})
/** Son kapanan ayda sıra dışı iade kesintisi, henüz incelemeye alınmamış: { …hakediş, times } */
export const oddCut = memo(() => oddPayouts(LAST).find((p) => !p.hold && p.step >= 0 && p.step < 3) ?? null)
/** Sözleşmesi 60 gün içinde biten en büyük bayi */
export const ending = memo(() => dealers().filter((d) => d.contract <= 60).sort((a, b) => b.live - a.live)[0] ?? null)
/** Yenilemenin en yığıldığı hafta: { from, amount, n } (from: bugünden gün) */
export const peakWeek = memo(() => {
  const list = renewals({ from: 0, to: HORIZON }), w = Array.from({ length: Math.floor(HORIZON / 7) }, (_, k) => { const xs = list.filter((r) => r.due >= k * 7 && r.due < k * 7 + 7); return { from: k * 7, n: xs.length, amount: xs.reduce((s, r) => s + r.amount, 0) } })
  return w.sort((a, b) => b.amount - a.amount)[0]
})
/** Bugün dokunulacak bayiler: 30 günde riskteki tutara göre [{ dealer, name, n, amount, risk, ids }] */
export const touchList = memo((n = 7) => clusters().slice(0, n))
