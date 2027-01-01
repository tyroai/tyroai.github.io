// Yenileme kuyruğu ve gelgit. Kurallar: canlı = vadesi en çok 7 gün geçmiş · yaklaşan = 15 gün içinde · 8. gün kayıp.
import { money, pct } from "@tyro/ui/lib/format.js"
import { person } from "@tyro/world/people.js"
import { GRACE, HORIZON, PACKAGES, SOON, TYPES } from "../data/catalog.js"
import { B, DEALERS, lapseOdds, NONE, priceAt, S } from "../data/world.js"
import { bizName } from "../data/names.js"
import { dateOf } from "../data/time.js"
import { cell, facts, mine } from "./facts.js"
import { memo, ops } from "./store.js"

/** Gün → durum: kacti · gecikti · bugun · yaklasan · aktif */
export const stateOf = (due) => (due < -GRACE ? "kacti" : due < 0 ? "gecikti" : due === 0 ? "bugun" : due <= SOON ? "yaklasan" : "aktif")
export const STATES = { kacti: { label: "Kaçtı", tone: "bad" }, gecikti: { label: "Kurtarılabilir", tone: "warn" }, bugun: { label: "Bugün", tone: "light" }, yaklasan: { label: "Yaklaşan", tone: "light" }, aktif: { label: "Aktif", tone: "good" } }
export const biz = (b) => ({ i: b, name: bizName(b, TYPES[B.type[b]].name), type: TYPES[B.type[b]].name })

/** Kaçma olasılığı ve nedenleri: { v, why: [{ label, v }] } (üreticiyle aynı etkenler) */
function riskOf(s, due, o) {
  const f = facts(), d = S.dealer[s], ren = cell(f.M.ren12, d, 24), lap = cell(f.M.lap12, d, 24), keep = (ren + 9.8) / (ren + lap + 12), silent = S.silent[s] > 30, first = S.terms[s] === 1, camp = S.camp[s] && first
  const list = []
  let v
  if (S.plan[s]) { v = 0.022 + (silent ? 0.1 : 0) + (1 - keep) * 0.06; list.push({ label: "Aylık abonelik", v: v - (silent ? 0.1 : 0) }); if (silent) list.push({ label: `${S.silent[s]} gündür sessiz`, v: 0.1 }) } else {
    v = lapseOdds(keep, S.pkg[s], { camp, silent, first })
    list.push({ label: "Bayinin yenilemesi", v: Math.max(0.02, 1 - keep - 0.05) })
    if (PACKAGES[S.pkg[s]].keep) list.push({ label: `${PACKAGES[S.pkg[s]].name} paketi`, v: -PACKAGES[S.pkg[s]].keep })
    if (silent) list.push({ label: `${S.silent[s]} gündür sessiz`, v: 0.34 })
    if (camp) list.push({ label: "Kampanyayla geldi", v: 0.12 })
    if (first) list.push({ label: "İlk yenilemesi", v: 0.03 })
  }
  if (due < 0) { const add = Math.min(0.9 - Math.min(v, 0.9), -due * 0.05); v += add; list.push({ label: `${-due} gün gecikti`, v: add }) }
  if (o.remind[s] && v < 0.95) { const cut = v * 0.35; v -= cut; list.push({ label: "Hatırlatıldı", v: -cut }) }
  return { v: Math.min(0.97, v), why: list }
}

/** Ham sıra: vadesi [−60, 45] aralığındaki ödenmemiş abonelikler, vadeye göre. Tutar güncel liste fiyatı: yenilenince doğan ödemenin aynısı */
const all = memo(() => {
  const { due, stop } = facts(), o = ops.get(), out = []
  for (let s = 0; s < S.n; s++) {
    if (stop[s] !== NONE || due[s] < -60 || due[s] > HORIZON || !mine(S.dealer[s])) continue
    const d = DEALERS[S.dealer[s]], r = riskOf(s, due[s], o), b = biz(S.biz[s]), lost = due[s] < -GRACE
    out.push({ s, id: `s-${s}`, due: due[s], date: dateOf(due[s]), state: stateOf(due[s]), amount: priceAt(S.pkg[s], S.plan[s], 0), risk: lost ? 1 : r.v, why: r.why, dealer: d.id, dealerName: d.name, region: d.region, biz: b.name, type: b.type, pkg: PACKAGES[S.pkg[s]].id, pkgName: PACKAGES[S.pkg[s]].name, plan: S.plan[s] ? "Aylık" : "Yıllık", terms: S.terms[s], silent: S.silent[s], camp: !!S.camp[s], reminded: o.remind[s] ?? 0, owner: o.assign[s] ? person(o.assign[s]) : null })
  }
  return out.sort((a, b) => a.due - b.due || b.amount - a.amount)
}, ["paid", "grace", "gone", "remind", "assign"])
/** Yenileme kuyruğu. Varsayılan pencere −7…45; { from, to, dealer, pkg, plan, minRisk } */
export const renewals = memo(({ from = -GRACE, to = HORIZON, dealer, pkg, plan, minRisk = 0 } = {}) => all().filter((r) => r.due >= from && r.due <= to && (!dealer || r.dealer === dealer) && (!pkg || r.pkg === pkg) && (!plan || r.plan === plan) && r.risk >= minRisk), ["paid", "grace", "gone", "remind", "assign"])
export const renewal = (id) => all().find((r) => r.id === id) ?? null
/** Kaçanlar (8-60 gün): geri kazanılabilir */
export const lostOnes = () => renewals({ from: -60, to: -GRACE - 1 })

/** Gelgit: gün gün [{ d, date, n, amount, risk, open, saved, lost, items }] (−21…45). amount = o gün vadesi gelen her şey */
export const tide = memo((from = -21, to = HORIZON) => {
  const { pays } = facts(), days = Array.from({ length: to - from + 1 }, (_, k) => ({ d: from + k, date: dateOf(from + k), n: 0, amount: 0, risk: 0, open: 0, saved: 0, lost: 0, items: [] }))
  for (let p = 0; p < pays.n; p++) { const q = pays.due[p]; if (pays.kind[p] && q >= from && q <= to && mine(S.dealer[pays.sub[p]])) { const x = days[q - from]; x.n++; x.amount += pays.net[p]; x.saved += pays.net[p] } }
  for (const r of all()) { if (r.due < from || r.due > to) continue; const x = days[r.due - from]; x.n++; x.amount += r.amount; x.items.push(r); if (r.state === "kacti") x.lost += r.amount; else { x.open += r.amount; x.risk += r.amount * r.risk } }
  return days
}, ["paid", "grace", "gone", "remind", "assign"])
/** Kurtarılan: son 30 günde vadesinden sonra ödeyenler + kullanıcının bugün yenilettikleri: { amount, n, today } */
export const rescued = memo(() => {
  const { pays } = facts(), o = ops.get()
  let amount = 0, n = 0, today = 0
  for (let p = 0; p < pays.n; p++) {
    if (!pays.kind[p] || pays.day[p] <= -30 || !mine(S.dealer[pays.sub[p]])) continue
    const own = pays.day[p] === 0 && o.paid[pays.sub[p]]
    if (own || pays.day[p] > pays.due[p]) { amount += pays.net[p]; n++; if (own) today += pays.net[p] }
  }
  return { amount, n, today }
}, ["paid", "grace", "gone"])
/** Bayi bayi kaçma tehlikesi (önümüzdeki `days` gün + gecikenler), en değerliden: [{ dealer, name, n, amount, risk, ids }] */
export const clusters = memo((days = 7, minRisk = 0.3) => {
  const m = new Map()
  for (const r of renewals({ to: days, minRisk })) { if (r.reminded) continue; const c = m.get(r.dealer) ?? m.set(r.dealer, { dealer: r.dealer, name: r.dealerName, n: 0, amount: 0, risk: 0, ids: [], s: [] }).get(r.dealer); c.n++; c.amount += r.amount; c.risk += r.amount * r.risk; c.ids.push(r.id); c.s.push(r.s) }
  return [...m.values()].sort((a, b) => b.risk - a.risk)
})
/** Bir aboneliğin riski: <Why> satırları */
export const riskWhy = (r) => ({ rows: [...r.why.map((x) => ({ label: x.label, v: x.v, text: pct(Math.abs(x.v)), op: x.v < 0 ? "−" : "+", tone: x.v < 0 ? "var(--ty-good)" : "var(--ty-bad)" })), { label: "Kaçma olasılığı", text: pct(r.risk), total: true }], source: `${money(r.amount)} · ${r.pkgName}` })
