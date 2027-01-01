// Hakediş: ay × bayi. Pay = ilk satış × oran + yenileme × oran + prim − marka katkısı − iade kesintisi ± düzeltme ± devir (net eksiye düşmez, açık sonraki aydan düşülür). Hepsi ödeme satırlarından.
import { moneyFull, pct } from "@tyro/ui/lib/format.js"
import { rng } from "@tyro/ui/lib/rng.js"
import { SET } from "../data/sets.js"
import { BONUS, BRAND, DISPUTES, PACKAGES, STEPS, tierOf } from "../data/catalog.js"
import { DEALERS, NONE, S } from "../data/world.js"
import { dateOf, LAST, monthFrom, monthKey, monthOf, NOW } from "../data/time.js"
import { cell, facts } from "./facts.js"
import { biz } from "./renewals.js"
import { dealers } from "./dealers.js"
import { memo, ops } from "./store.js"

/** Tohum: son kapanan ayda kim hangi adımda, kim itirazda */
const seed = DEALERS.map((d) => { const r = rng(`${SET.seed}hakedis:${d.name}`); return { step: d.story.iade ? 2 : r.weighted([[2, 62], [1, 20], [3, 18]]), dispute: r.chance(0.07), cut: r.between(0.04, 0.16), reason: r.int(0, DISPUTES.length - 1) } })
const GATE = STEPS.findIndex((s) => s.id === "onay") // satış yöneticisinin tarağı
const at = (month) => (typeof month === "string" ? monthFrom(month) : month) ?? LAST

/** Bir ayın hakediş satırları (varsayılan: son kapanan ay). month: sıra ya da "2026-12" */
const build = memo((m) => {
  const { M } = facts(), o = ops.get(), owed = new Map(m > 0 ? build(m - 1).map((p) => [p.dealer, p.owed]) : [])
  const rows = dealers().filter((d) => cell(M.live, d.i, m) + cell(M.gross, d.i, m) > 0).map((d) => {
    const key = `${d.id}:${monthKey(m)}`, mine = o.payout[key] ?? {}, s = seed[d.i], tier = tierOf(m === NOW ? d.tier : DEALERS[d.i].tier), g = (k) => cell(M[k], d.i, m)
    const ren = g("ren"), dec = ren + g("lap"), rate = dec ? ren / dec : null, won = dec >= BONUS.min && rate >= BONUS.over
    const first = Math.round(g("first") * tier.first), renew = Math.round(g("renew") * tier.renew), bonus = won ? Math.round(g("renew") * BONUS.rate) : 0
    const brand = Math.round((g("first") + g("renew")) * BRAND), claw = Math.round(g("claw") * tier.first), gross = first + renew + bonus, cut = brand + claw, adjust = mine.adjust ?? 0
    const base = m === LAST && s.dispute ? { reason: DISPUTES[s.reason], amount: Math.round(gross * s.cut), state: "acik", by: d.owner } : null
    const dispute = mine.dispute === undefined ? base : mine.dispute, debt = owed.get(d.id) ?? 0, due = gross - cut + adjust - debt, left = Math.max(0, -due), carry = left - debt, step = m === NOW ? -1 : (mine.step ?? (m === LAST ? s.step : STEPS.length - 1))
    return { id: key, m, month: monthKey(m), dealer: d.id, name: d.name, region: d.region, tier: tier.id, rates: tier, sales: g("first"), renewals: g("renew"), ciro: g("first") + g("renew") - g("refund"), refunds: g("claw"), rate, decisions: dec, first, renew, bonus, brand, claw, gross, cut, adjust, carry, owed: left, net: Math.max(0, due), step, status: m === NOW ? "birikiyor" : mine.hold ? "incelemede" : dispute?.state === "acik" ? "itiraz" : STEPS[step].id, hold: !!mine.hold, checked: !!mine.checked, dispute }
  }).sort((a, b) => b.net - a.net)
  // İade kesintisi ayın olağan payının kaç katı? Büyük ve çok üstündeyse sıra dışıdır: topluca onaylanmaz, incelemesi bitince olağana döner
  const usual = rows.reduce((s, r) => s + r.claw, 0) / Math.max(1, rows.reduce((s, r) => s + r.gross, 0))
  for (const r of rows) { r.times = usual ? r.claw / Math.max(1, r.gross) / usual : 0; r.odd = !r.checked && r.claw > 8000 && r.times > 2.5 }
  return rows
})
export const payouts = (month = LAST) => build(at(month))
export const payout = (id) => { const [b, k] = String(id).split(":"); return payouts(k).find((p) => p.dealer === b) ?? null }
export const PAYOUT_STATES = { birikiyor: { label: "Birikiyor", tone: "off" }, hazir: { label: "Hazırlandı", tone: "off" }, bayi: { label: "Bayi Geliştirme", tone: "off" }, onay: { label: "Onay bekliyor", tone: "light" }, odeme: { label: "Ödemede", tone: "good" }, odendi: { label: "Ödendi", tone: "good" }, itiraz: { label: "İtiraz", tone: "warn" }, incelemede: { label: "İncelemede", tone: "bad" } }

/** Ay toplamı: { n, sales, renewals, first, renew, bonus, brand, claw, gross, cut, adjust, carry, net, waiting, disputes, byTier }. waiting: satış yöneticisinin önünde duran her hakediş, itirazlısı da */
export const payoutTotals = memo((month = LAST) => {
  const rows = payouts(month), t = { n: rows.length, waiting: 0, disputes: 0, byTier: {} }
  for (const k of ["sales", "renewals", "ciro", "first", "renew", "bonus", "brand", "claw", "gross", "cut", "adjust", "carry", "net"]) t[k] = rows.reduce((s, r) => s + r[k], 0)
  for (const r of rows) { if (r.step === GATE) t.waiting++; if (r.status === "itiraz") t.disputes++; t.byTier[r.tier] = (t.byTier[r.tier] ?? 0) + r.net }
  return t
})
/** 25 ayın net hakedişi: [{ m, key, net, gross }] */
export const payoutSeries = memo((dealer = null) => Array.from({ length: NOW + 1 }, (_, m) => { const rows = payouts(m).filter((r) => !dealer || r.dealer === dealer); return { m, key: monthKey(m), net: rows.reduce((s, r) => s + r.net, 0), gross: rows.reduce((s, r) => s + r.gross, 0) } }))
/** "Neden bu tutar?": <Why> satırları */
export function payoutWhy(p) {
  const row = (label, v, op, tone) => ({ label, v, text: moneyFull(Math.abs(v)), op, tone })
  return { rows: [row(`İlk satış ${pct(p.rates.first)}`, p.first), row(`Yenileme ${pct(p.rates.renew)}`, p.renew, "+"), ...(p.bonus ? [row("Yenileme primi", p.bonus, "+", "var(--ty-good)")] : []), row("Marka katkısı", p.brand, "−"), ...(p.claw ? [row("İade kesintisi", p.claw, "−", "var(--ty-bad)")] : []), ...(p.adjust ? [row("Düzeltme", p.adjust, p.adjust > 0 ? "+" : "−")] : []), ...(p.carry ? [row("Devir", p.carry, p.carry > 0 ? "+" : "−")] : []), { label: "Net", text: moneyFull(p.net), total: true }], source: `${p.tier} kademesi, KDV hariç` }
}
/** Bir hakedişin dayandığı satırlar: [{ no, day, date, biz, pkg, kind: "İlk satış"|"Yenileme"|"İade", net, share }] */
export const payoutLines = memo((id) => {
  const p = payout(id), { pays } = facts(), i = p && DEALERS.findIndex((d) => d.id === p.dealer), out = []
  if (!p || i < 0) return out
  for (let k = 0; k < pays.n; k++) {
    const s = pays.sub[k]
    if (S.dealer[s] !== i) continue
    const base = { no: k, biz: biz(S.biz[s]).name, pkg: PACKAGES[S.pkg[s]].name, net: pays.net[k] }
    if (monthOf(pays.day[k]) === p.m) out.push({ ...base, day: pays.day[k], date: dateOf(pays.day[k]), kind: pays.kind[k] ? "Yenileme" : "İlk satış", share: Math.round(pays.net[k] * (pays.kind[k] ? p.rates.renew : p.rates.first)) })
    if (pays.refund[k] !== NONE && monthOf(pays.refund[k]) === p.m) out.push({ ...base, day: pays.refund[k], date: dateOf(pays.refund[k]), kind: "İade", net: -pays.net[k], share: -Math.round(pays.net[k] * p.rates.first) })
  }
  return out.sort((a, b) => b.day - a.day)
})
/** İade kesintisi olağanın çok üstünde olanlar: [{ …hakediş, times }] */
export const oddPayouts = memo((month = LAST) => payouts(month).filter((r) => r.odd).sort((a, b) => b.claw - a.claw))
/** Karar ister mi: itirazlı, incelemede ya da iadesi sıra dışı. Topluca onaylanmaz, tek tek bakılır */
export const needsEye = (r) => r.step >= 0 && r.step < STEPS.length - 1 && (r.status === "itiraz" || r.hold || (r.odd && r.step === GATE))
/** Satış yöneticisinin masası: { ready: tek basışla geçecekler, decide: karar isteyenler }. Kendi tarağı boşalınca başka tarakta kalan itiraza bakar */
export const payoutDesk = memo((month = LAST) => {
  const rows = payouts(month), eye = rows.filter(needsEye), mine = eye.filter((r) => r.step === GATE)
  return { ready: rows.filter((r) => r.status === "onay" && !r.odd), decide: mine.length ? mine : eye }
})
