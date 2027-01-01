// Tahsilat defteri: satır numaraları sıkıştırılmış durur, satır nesnesi yalnız ekrana gelince kurulur (sanal kaydırma).
import { fold } from "@tyro/ui/lib/format.js"
import { hash } from "@tyro/ui/lib/rng.js"
import { PACKAGES } from "../data/catalog.js"
import { DEALERS, NONE, S } from "../data/world.js"
import { dateOf, monthKey, monthOf, NOW } from "../data/time.js"
import { facts, mine, total, vatOf } from "./facts.js"
import { biz } from "./renewals.js"
import { memo } from "./store.js"

export const PAY_STATES = { odendi: { label: "Ödendi", tone: "good" }, isleniyor: { label: "İşleniyor", tone: "light" }, iade: { label: "İade", tone: "bad" } }
export const WAYS = ["Kart", "Havale", "Kart", "Kart", "Havale"]
/** Fatura: kesilmedi → iletildi → tamamlandı; iade edilenin faturası iptal olur */
export const BILLS = { tamam: { label: "Tamamlandı", tone: "iyi" }, iletildi: { label: "İletildi", tone: "yeni" }, kesilmedi: { label: "Kesilmedi", tone: "uyari" }, iptal: { label: "İptal", tone: "kotu" } }
const billOf = (pays, p) => { const d = pays.day[p], h = hash(`fatura:${p}`) % 100; return pays.refund[p] !== NONE ? "iptal" : d >= -1 ? (h < 55 ? "kesilmedi" : "iletildi") : d >= -6 ? (h < 9 ? "kesilmedi" : h < 46 ? "iletildi" : "tamam") : h < 1 ? "iletildi" : "tamam" }
const stateOf = (pays, p) => (pays.refund[p] !== NONE ? "iade" : pays.day[p] >= -2 && hash(`durum:${p}`) % 3 === 0 ? "isleniyor" : "odendi")

/** Satır: { no, code, cust (müşteri kimliği), bill (fatura durumu), doc (belge no), day, date, m, dealer, dealerName, biz, pkg, pkgName, plan, kind, net, vat, gross, state, way, refund } · tutarlar ₺, gross KDV dahil */
const rows = memo(() => new Map())
export function payRow(p) {
  const box = rows()
  if (box.has(p)) return box.get(p)
  const { pays } = facts(), s = pays.sub[p], d = DEALERS[S.dealer[s]], date = dateOf(pays.day[p]), net = pays.net[p], vat = vatOf(net)
  const r = { no: p, code: `TF${String(date.getFullYear()).slice(2)}-${String(10000 + p).slice(-5)}`, day: pays.day[p], date, m: monthOf(pays.day[p]), s, cust: `m-${S.biz[s]}`, dealer: d.id, dealerName: d.name, city: d.city, biz: biz(S.biz[s]).name, bill: billOf(pays, p), doc: `BF${String(date.getFullYear()).slice(2)}${String(100000 + ((p * 7919) % 899999)).slice(-6)}`, pkg: PACKAGES[S.pkg[s]].id, pkgNo: S.pkg[s], pkgName: PACKAGES[S.pkg[s]].name, plan: S.plan[s] ? "Aylık" : "Yıllık", kind: pays.kind[p] ? "Yenileme" : "İlk satış", net, vat, gross: net + vat, state: stateOf(pays, p), way: WAYS[hash(`yol:${s}`) % WAYS.length], refund: pays.refund[p] === NONE ? null : dateOf(pays.refund[p]) }
  box.set(p, r)
  return r
}
/** Kapsamdaki bütün satır numaraları, yeniden eskiye */
const order = memo(() => {
  const { pays } = facts(), ids = []
  for (let p = 0; p < pays.n; p++) if (mine(S.dealer[pays.sub[p]])) ids.push(p)
  return ids.sort((a, b) => pays.day[b] - pays.day[a] || b - a)
})
/** Süzülmüş satır numaraları: payments({ q, month: "2026-12", dealer, pkg, plan, kind, state }) → number[]; satırı payRow(no) verir */
export const payments = memo(({ q = "", month, dealer, pkg, plan, kind, state, bill, cust, day } = {}) => {
  const words = fold(q).split(/\s+/).filter(Boolean)
  if (!words.length && !month && !dealer && !pkg && !plan && !kind && !state && !bill && !cust && day == null) return order()
  return order().filter((p) => {
    const r = payRow(p)
    if ((month && monthKey(r.m) !== month) || (dealer && r.dealer !== dealer) || (pkg && r.pkg !== pkg) || (plan && r.plan !== plan) || (kind && r.kind !== kind) || (state && r.state !== state) || (bill && r.bill !== bill) || (cust && r.cust !== cust) || (day != null && r.day !== day)) return false
    if (!words.length) return true
    r.text ??= fold(`${r.code} ${r.doc} ${r.city} ${r.biz} ${r.dealerName} ${r.pkgName} ${r.plan} ${r.kind}`)
    return words.every((w) => r.text.includes(w))
  })
})
/** Seçili satırların toplamı. Ödemeler: { n, gross, vat, net } · iade edilenler ayrı: back { n, gross, vat, net } */
export const paySum = memo((filter = {}) => {
  const zero = () => ({ n: 0, gross: 0, vat: 0, net: 0 }), out = { ...zero(), back: zero() }
  for (const p of payments(filter)) { const r = payRow(p), t = r.state === "iade" ? out.back : out; t.n++; t.gross += r.gross; t.vat += r.vat; t.net += r.net }
  return out
})
/** Aylık tahsilat eğrisi (KDV dahil): [{ m, key, gross, refunded, net }] 25 nokta. gross: tahsil edilen · refunded: o ay iade edilen · net: gross − refunded */
export const collections = memo(() => Array.from({ length: NOW + 1 }, (_, m) => { const gross = total("gross", m), refunded = total("refundGross", m); return { m, key: monthKey(m), gross, refunded, net: gross - refunded } }))
