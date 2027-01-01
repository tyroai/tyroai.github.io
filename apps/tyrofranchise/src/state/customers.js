// Müşteriler ve cihazlar: aboneliğin iki yüzü. Müşteri satırı aboneliklerinden toplanır; canlı, ciro ve vade öteki ekranlarla aynı kuralı okur.
import { hash } from "@tyro/ui/lib/rng.js"
import { PACKAGES, SOON, TYPES } from "../data/catalog.js"
import { cardOf, deviceOf, LINKS, MODELS, subsOf } from "../data/people.js"
import { B, DEALERS, NONE, S } from "../data/world.js"
import { dateOf } from "../data/time.js"
import { facts, mine } from "./facts.js"
import { biz, renewals, RISK_DAYS, stateOf as dueState } from "./renewals.js"
import { memo } from "./store.js"

/** Müşterinin durumu. sira: listede öncelik */
export const CUST = { gecikti: { label: "Gecikti", tone: "kotu", sira: 0 }, yakin: { label: "Vadesi yakın", tone: "uyari", sira: 1 }, sessiz: { label: "Sessiz", tone: "uyari", sira: 2 }, yeni: { label: "Yeni", tone: "yeni", sira: 3 }, aktif: { label: "Aktif", tone: "iyi", sira: 4 }, kayip: { label: "Kayıp", tone: "", sira: 5 } }
/** Büyüklük: canlı abonelik sayısına göre */
export const SIZES = [{ id: "grup", label: "Grup", tip: "8 ve üstü abonelik", min: 8 }, { id: "orta", label: "Orta", tip: "2-7 abonelik", min: 2 }, { id: "tekil", label: "Tekil", tip: "Tek abonelik", min: 0 }]
const sizeOf = (n) => SIZES.find((x) => n >= x.min).id

const HIGH = 9999
/** Bütün müşteriler, yıllık cirodan: [{ id: "m-12", b, name, type, dealer, dealerName, city, region, live, subs, devices, arr, paid12, since, due, risk, state, size, pkgs: canlı ürün no'ları }] */
export const customers = memo(() => {
  const { due, stop, end, net, pays } = facts(), rows = new Map()
  for (let s = 0; s < S.n; s++) {
    const i = S.dealer[s]; if (!mine(i)) continue
    const b = S.biz[s]; let r = rows.get(b)
    if (!r) { const d = DEALERS[i], x = biz(b); rows.set(b, (r = { id: `m-${b}`, b, name: x.name, type: x.type, big: !!B.big[b], dealer: d.id, dealerName: d.name, city: d.city, region: d.region, plate: d.plate, live: 0, subs: 0, devices: 0, arr: 0, paid12: 0, since: 0, last: 0, due: HIGH, quiet: 0, mask: 0, risk: 0 })) }
    r.subs++; if (S.start[s] < r.since) r.since = S.start[s]
    if (end[s] < 0) { if (r.last === 0 || end[s] > r.last) r.last = end[s]; continue }
    r.live++; r.arr += net[s] * (S.plan[s] ? 12 : 1); r.mask |= 1 << S.pkg[s]
    if (PACKAGES[S.pkg[s]].term) { r.devices++; if (S.silent[s] > 30) r.quiet++ }
    if (stop[s] === NONE && due[s] < r.due) r.due = due[s]
  }
  for (let p = 0; p < pays.n; p++) if (pays.day[p] > -365 && pays.refund[p] === NONE) { const r = rows.get(S.biz[pays.sub[p]]); if (r) r.paid12 += pays.net[p] }
  for (const x of renewals({ to: RISK_DAYS })) { const r = rows.get(S.biz[x.s]); if (r) r.risk += x.amount * x.risk }
  const out = [...rows.values()]
  for (const r of out) { r.pkgs = PACKAGES.filter((_, i) => r.mask & (1 << i)).map((p) => p.i); r.size = sizeOf(r.live); r.due = r.due === HIGH ? null : r.due; r.state = !r.live ? "kayip" : r.due != null && r.due < 0 ? "gecikti" : r.due != null && r.due <= SOON ? "yakin" : r.quiet ? "sessiz" : r.since > -60 ? "yeni" : "aktif" }
  return out.sort((a, b) => b.arr - a.arr || b.paid12 - a.paid12)
}, ["paid", "grace", "gone", "remind"])
export const customer = (id) => customers().find((c) => c.id === id) ?? null

export const DEVICE = { gecikti: { label: "Süresi geçti", tone: "kotu" }, yakin: { label: "Süresi doluyor", tone: "uyari" }, sessiz: { label: "Sessiz", tone: "uyari" }, calisiyor: { label: "Çalışıyor", tone: "iyi" }, kapali: { label: "Kapalı", tone: "" } }
const deviceState = (due, end, silent) => (end < 0 ? "kapali" : due < 0 ? "gecikti" : silent > 30 ? "sessiz" : due <= SOON ? "yakin" : "calisiyor")
/** Aboneliğin kartı: cihaz isteyende seri no, model ve bağlantı da gelir */
const subRow = (s) => {
  const { due, end, net } = facts(), p = PACKAGES[S.pkg[s]], live = end[s] >= 0, d = DEALERS[S.dealer[s]], x = biz(S.biz[s])
  return { s, id: `s-${s}`, cust: `m-${S.biz[s]}`, biz: x.name, type: x.type, dealer: d.id, dealerName: d.name, city: d.city, pkg: p.id, pkgName: p.name, pkgNo: p.i, plan: S.plan[s] ? "Aylık" : "Yıllık", start: S.start[s], startDate: dateOf(S.start[s]), due: due[s], dueDate: dateOf(due[s]), live, state: live ? (due[s] < 0 ? "gecikti" : due[s] <= SOON ? "yakin" : "aktif") : "kayip", renewal: dueState(due[s]), price: net[s], terms: S.terms[s], silent: S.silent[s], ...(p.term ? { ...deviceOf(s), term: true, dev: deviceState(due[s], end[s], S.silent[s]) } : { term: false }) }
}
/** Bir müşterinin abonelikleri: önce canlılar, vadesi yakın olandan */
export const subscriptions = memo((id) => subsOf(+String(id).slice(2)).map(subRow).sort((a, b) => b.live - a.live || a.due - b.due), ["paid", "grace", "gone"])
export const cardFor = (id) => cardOf(+String(id).slice(2))
/** Cihazlar: [{ …abonelik, serial, model, link, dev }], önce bakılacaklar */
export const devices = memo(() => { const out = [], rank = { gecikti: 0, sessiz: 1, yakin: 2, calisiyor: 3, kapali: 4 }; for (let s = 0; s < S.n; s++) if (PACKAGES[S.pkg[s]].term && mine(S.dealer[s])) out.push(subRow(s)); return out.sort((a, b) => rank[a.dev] - rank[b.dev] || a.due - b.due) }, ["paid", "grace", "gone"])
/** Cihaz parkının dökümü (yalnız çalışanlar): { n, models: [n, n], links: [n, n], quiet, closed } */
export const park = memo(() => { const t = { n: 0, models: MODELS.map(() => 0), links: LINKS.map(() => 0), quiet: 0, closed: 0 }; for (const d of devices()) { if (d.dev === "kapali") { t.closed++; continue } t.n++; t.models[d.m]++; t.links[LINKS.indexOf(d.link)]++; if (d.dev === "sessiz") t.quiet++ } return t }, ["paid", "grace", "gone"])
/** Sektörler: [{ id, name, customers, live, arr, risk, top: en çok aldığı ürün no, share }] */
export const sectors = memo(() => {
  const all = customers().filter((c) => c.live), total = all.reduce((s, c) => s + c.arr, 0) || 1
  return TYPES.map((t) => { const xs = all.filter((c) => c.type === t.name), n = PACKAGES.map((p) => xs.filter((c) => c.mask & (1 << p.i)).length), arr = xs.reduce((s, c) => s + c.arr, 0); return { id: t.id, name: t.name, customers: xs.length, live: xs.reduce((s, c) => s + c.live, 0), arr, risk: xs.reduce((s, c) => s + c.risk, 0), mix: n, top: n.indexOf(Math.max(...n)), share: arr / total } }).filter((x) => x.customers).sort((a, b) => b.arr - a.arr)
}, ["paid", "grace", "gone", "remind"])
export { LINKS, MODELS }
/** Kimliği sabit küçük sayı (çizimde çeşit için) */
export const pickOf = (id, n) => hash(id) % n
