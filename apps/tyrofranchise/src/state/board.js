// Sıralama motoru: Enler, Genel bakış ve ürün sayfası aynı satırları okur. Konu × dönem → ciro, abonelik, yeni, kayıp, yenileme, büyüme.
import { person } from "@tyro/world/people.js"
import { CITIES } from "@tyro/world/cities.js"
import { PACKAGES, TYPES, YEAR } from "../data/catalog.js"
import { B, DEALERS, NONE, S } from "../data/world.js"
import { NOW, END, monthKey, POINTS } from "../data/time.js"
import { GRACE } from "../data/catalog.js"
import { AGO, breathOf, cell, facts, mine } from "./facts.js"
import { biz, renewals, RISK_DAYS } from "./renewals.js"
import { dealers } from "./dealers.js"
import { memo } from "./store.js"

export const SPANS = [{ id: 30, label: "30 gün" }, { id: 90, label: "90 gün" }, { id: 365, label: "12 ay" }]
const REPS = [...new Set(DEALERS.map((d) => d.rep))], PLATES = CITIES.map((c) => c.plate), byPlate = new Map(CITIES.map((c) => [c.plate, c]))
/** Konular: satır anahtarı ve adı */
export const SUBJECTS = [
  { id: "bayi", label: "Bayiler", one: "bayi", n: DEALERS.length, key: (s) => S.dealer[s], row: (i) => ({ id: DEALERS[i].id, name: DEALERS[i].name, sub: DEALERS[i].city === DEALERS[i].name ? DEALERS[i].region : DEALERS[i].city }) },
  { id: "urun", label: "Ürünler", one: "ürün", n: PACKAGES.length, key: (s) => S.pkg[s], row: (i) => ({ id: PACKAGES[i].id, name: PACKAGES[i].name, sub: PACKAGES[i].note }) },
  { id: "musteri", label: "Müşteriler", one: "müşteri", n: B.n, key: (s) => S.biz[s], row: (i) => ({ id: `m-${i}`, name: biz(i).name, sub: DEALERS[B.dealer[i]].name }) },
  { id: "il", label: "İller", one: "il", n: 82, key: (s) => DEALERS[S.dealer[s]].plate, row: (i) => ({ id: `il-${i}`, name: byPlate.get(i)?.name ?? "", sub: byPlate.get(i)?.region ?? "", plate: i }) },
  { id: "satisci", label: "Satışçılar", one: "satışçı", n: REPS.length, key: (s) => REPS.indexOf(DEALERS[S.dealer[s]].rep), row: (i) => ({ id: REPS[i], name: person(REPS[i]).name, sub: [...new Set(DEALERS.filter((d) => d.rep === REPS[i]).map((d) => (d.plate === 34 ? "İstanbul" : d.region)))].slice(0, 2).join(", ") }) },
  { id: "sektor", label: "Sektörler", one: "sektör", n: TYPES.length, key: (s) => B.type[S.biz[s]], row: (i) => ({ id: TYPES[i].id, name: TYPES[i].name, sub: "" }) },
]
export const subject = (id) => SUBJECTS.find((x) => x.id === id) ?? SUBJECTS[0]
/** Kapsam: { dealer, cust, pkg, region, rep } → (abonelik no) uyuyor mu */
function within(only) {
  const d = only.dealer ? DEALERS.findIndex((x) => x.id === only.dealer) : -1, b = only.cust ? +only.cust.slice(2) : -1
  return (s) => mine(S.dealer[s]) && (!only.dealer || S.dealer[s] === d) && (b < 0 || S.biz[s] === b) && (only.pkg == null || S.pkg[s] === only.pkg) && (!only.region || DEALERS[S.dealer[s]].region === only.region) && (!only.rep || DEALERS[S.dealer[s]].rep === only.rep)
}
/** [{ id, name, sub, rev, revWas, revGrowth, live, was, change, growth, fresh, freshWas, lost, arr, breath, breathN, each }] · span: gün · live ve büyüme dönem başına göre */
export const board = memo((by = "bayi", span = 90, only = {}) => {
  const q = subject(by), n = q.n, { end, net, pays, back, stop } = facts(), z = () => new Float64Array(n), rev = z(), revWas = z(), live = z(), was = z(), fresh = z(), freshWas = z(), lost = z(), arr = z(), ren = z(), lap = z(), seen = new Uint8Array(n)
  const ok = within(only), keys = new Int32Array(S.n).fill(-1)
  for (let s = 0; s < S.n; s++) {
    if (!ok(s)) continue
    const k = (keys[s] = q.key(s)), last = back[s] ? S.due[s] + GRACE : end[s], a = S.start[s]; seen[k] = 1
    if (end[s] >= 0) { live[k]++; arr[k] += net[s] * (S.plan[s] ? 12 : 1) }
    if (a <= -span && last >= -span) was[k]++
    if (a > -span) fresh[k]++; else if (a > -2 * span) freshWas[k]++
    if (last < 0 && last + 1 > -span) lost[k]++
    if (last < 0 && last >= -YEAR && !S.plan[s] && (stop[s] === NONE || stop[s] === 0 || back[s])) lap[k]++
  }
  for (let p = 0; p < pays.n; p++) {
    const k = keys[pays.sub[p]]; if (k < 0) continue
    const d = pays.day[p], v = pays.net[p]
    if (d > -span) rev[k] += v; else if (d > -2 * span) revWas[k] += v
    if (pays.kind[p] && !S.plan[pays.sub[p]] && d > -YEAR) ren[k]++
    if (pays.refund[p] !== NONE) { const r = pays.refund[p]; if (r > -span) rev[k] -= v; else if (r > -2 * span) revWas[k] -= v }
  }
  const out = []
  for (let k = 0; k < n; k++) if (seen[k]) { const c = ren[k] + lap[k]; out.push({ k, ...q.row(k), rev: rev[k], revWas: revWas[k], revGrowth: revWas[k] > 0 ? rev[k] / revWas[k] - 1 : null, live: live[k], was: was[k], change: live[k] - was[k], growth: was[k] >= 8 ? live[k] / was[k] - 1 : null, fresh: fresh[k], freshWas: freshWas[k], lost: lost[k], arr: arr[k], breath: c ? ren[k] / c : null, breathN: c, each: live[k] ? arr[k] / live[k] : 0 }) }
  return out.sort((a, b) => b.rev - a.rev)
}, ["paid", "grace", "gone"])

/** Aylık akış: [{ m, key, live, rev, first, renew }] 25 nokta · only: { dealer, pkg, region, cust } */
export const flow = memo((only = {}) => {
  const { end, pays, back } = facts(), out = Array.from({ length: POINTS }, (_, m) => ({ m, key: monthKey(m), live: 0, rev: 0, first: 0, renew: 0, back: 0 }))
  const ok = within(only), use = new Uint8Array(S.n)
  for (let s = 0; s < S.n; s++) { if (!ok(s)) continue; use[s] = 1; const last = back[s] ? S.due[s] + GRACE : end[s]; for (let m = 0; m < POINTS; m++) if (S.start[s] <= END[m] && END[m] <= last) out[m].live++; if (back[s]) out[NOW].live++ }
  const at = (day) => { let m = 0; while (m < NOW && END[m] < day) m++; return m }
  for (let p = 0; p < pays.n; p++) { if (!use[pays.sub[p]]) continue; const x = out[at(pays.day[p])], v = pays.net[p]; x[pays.kind[p] ? "renew" : "first"] += v; x.rev += v; if (pays.refund[p] !== NONE) { const y = out[at(pays.refund[p])]; y.rev -= v; y.back += v } }
  return out
}, ["paid", "grace", "gone"])
/** Gün gün tahsilat (net, KDV hariç): { [gün]: { v, n } } son `back` gün */
export const daily = memo((span = 371, only = {}) => { const { pays } = facts(), ok = within(only), out = new Map(); for (let p = 0; p < pays.n; p++) { const d = pays.day[p]; if (d <= -span || !ok(pays.sub[p])) continue; const x = out.get(d) ?? out.set(d, { v: 0, n: 0 }).get(d); x.v += pays.net[p]; x.n++ } return out }, ["paid", "grace", "gone"])

/** Satışçılar: sıralama satırı + bayileri, ziyareti, hedefi */
export const reps = memo((span = 90) => board("satisci", span).map((r) => {
  const mineOnes = dealers().filter((d) => d.rep === r.id), sum = (f) => mineOnes.reduce((s, d) => s + f(d), 0)
  return { ...r, dealers: mineOnes, visits: sum((d) => d.visits.filter((v) => v.day > -span).length), target: sum((d) => d.target), fresh90: sum((d) => d.fresh90), weak: mineOnes.filter((d) => d.mood === "sonuyor").length }
}), ["paid", "grace", "gone", "target", "visits", "opened", "cand", "contract", "tier"])

/** Genel rakamlar, kapsama göre: { rev, revWas, live, was, fresh, freshWas, lost, arr, breath, breathWas, risk, riskN, dealers, weak, quiet, biz } */
export const brief = memo((only = {}) => {
  const rows = board("bayi", 30, only), q = board("bayi", 90, only), { M } = facts(), list = dealers().filter((d) => (!only.region || d.region === only.region) && (!only.rep || d.rep === only.rep)), sum = (xs, f) => xs.reduce((s, x) => s + f(x), 0), m = (g, k) => sum(list, (d) => (d.i < DEALERS.length ? cell(M[g], d.i, k) : 0)), due = renewals({ to: RISK_DAYS }).filter((r) => (!only.region || r.region === only.region) && (!only.rep || list.some((d) => d.id === r.dealer)))
  return { rev: sum(rows, (r) => r.rev), revWas: sum(rows, (r) => r.revWas), fresh: sum(rows, (r) => r.fresh), freshWas: sum(rows, (r) => r.freshWas), lost: sum(rows, (r) => r.lost), live: sum(q, (r) => r.live), was: sum(q, (r) => r.was), arr: sum(q, (r) => r.arr), breath: breathOf(m("ren12", NOW), m("lap12", NOW)).rate, breathWas: breathOf(m("ren12", AGO), m("lap12", AGO)).rate, risk: sum(due, (r) => r.amount * r.risk), riskN: due.length, dealers: list.length, weak: list.filter((d) => d.mood === "sonuyor").length, quiet: sum(list, (d) => d.quiet), biz: sum(list, (d) => d.biz) }
})
