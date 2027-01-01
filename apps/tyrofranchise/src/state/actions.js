// Eylemler: hepsi kalıcıdır ve geri alma işlevi döndürür → toast("3 abonelik yenilendi", { undo: renew(ids) })
import { iso } from "@tyro/ui/lib/format.js"
import { STAGES, STEPS } from "../data/catalog.js"
import { dateOf, TODAY, workdayAfter } from "../data/time.js"
import { candidate } from "./growth.js"
import { dealer, tierNext } from "./dealers.js"
import { payout } from "./payouts.js"
import { act, ops, view } from "./store.js"

const list = (x) => (Array.isArray(x) ? x : [x])
/** "s-12" | 12 | kuyruk satırı → abonelik no */
const subs = (ids) => list(ids).map((x) => (typeof x === "object" ? x.s : +String(x).replace("s-", "")))
const each = (keys, v) => Object.fromEntries(keys.map((k) => [k, typeof v === "function" ? v(k) : v]))

// Yenileme
/** Ödeme alındı: bugün tarihli tahsilat satırı doğar, vade bir dönem uzar */
export const renew = (ids) => { const k = subs(ids); return act("Yenileme", { paid: each(k, { at: iso(TODAY) }), gone: each(k, undefined) }) }
/** Süre ver: vade öteye kayar, ödeme alınmaz */
export const extend = (ids, days = 7) => act("Süre", { grace: each(subs(ids), (k) => (ops.get().grace[k] ?? 0) + days) })
export const remind = (ids) => act("Hatırlatma", { remind: each(subs(ids), (k) => (ops.get().remind[k] ?? 0) + 1) })
export const assign = (ids, personId) => act("Atama", { assign: each(subs(ids), personId) })
export const letGo = (ids, reason = "Ulaşılamadı") => act("Kayıp", { gone: each(subs(ids), reason) })

// Bayi
/** when: Date | gün sayısı (verilmezse iki iş günü sonra) */
export function planVisit(dealerId, { when, who, kind = "Olağan", note = "" } = {}) {
  const d = dealer(dealerId), date = when instanceof Date ? when : dateOf(workdayAfter(typeof when === "number" ? when : 2))
  return act("Ziyaret", { visits: [...ops.get().visits, { id: `z-${Date.now()}-${ops.get().visits.length}`, dealer: dealerId, date: iso(date), who: who ?? d.rep, kind, note }] })
}
export const cancelVisit = (id) => act("Ziyaret iptali", { visits: ops.get().visits.filter((v) => v.id !== id) })
export const setTarget = (dealerId, n) => act("Hedef", { target: { [dealerId]: Math.max(1, Math.round(n)) } })
export const setTier = (dealerId, tier) => act("Kademe", { tier: { [dealerId]: tier } })
export const promote = (dealerId) => { const t = tierNext(dealerId); return t ? setTier(dealerId, t.next) : () => {} }
export const renewContract = (dealerId, days = 1095) => act("Sözleşme", { contract: { [dealerId]: (ops.get().contract[dealerId] ?? 0) + days } })

// Hakediş (kimlik: "b-12:2026-12")
const pay = (label, ids, f) => act(label, { payout: Object.fromEntries(list(ids).map((id) => [id, { ...ops.get().payout[id], ...f(payout(id)) }])) })
/** Bir adım ilerlet (onay → ödeme → ödendi). İtirazda ve incelemede olan atlanır */
export const approve = (ids) => pay("Onay", list(ids).filter((id) => { const p = payout(id); return p && !p.hold && p.status !== "itiraz" && p.step >= 0 && p.step < STEPS.length - 1 }), (p) => ({ step: p.step + 1 }))
/** İncelemeye al; bitirince (on: false) hakediş bakılmış sayılır ve olağan onaya döner */
export const hold = (id, on = true) => pay("İnceleme", id, () => (on ? { hold: true } : { hold: false, checked: true }))
export const dispute = (id, { reason, amount }) => pay("İtiraz", id, (p) => ({ dispute: { reason, amount: Math.round(amount), state: "acik", by: dealer(p.dealer)?.owner } }))
/** İtirazı karara bağla: kabulde tutar (ya da `amount`) nete eklenir */
export const settle = (id, accept, amount) => pay("Karar", id, (p) => ({ dispute: { ...p.dispute, state: accept ? "kabul" : "ret" }, adjust: accept ? Math.round(amount ?? p.dispute.amount) : 0 }))

// Aday
const cand = (label, id, v) => act(label, { cand: { [id]: { ...ops.get().cand[id], ...v } } })
/** place: placeAt(lon, lat) sonucu */
export const placeCandidate = (id, place) => cand("Yer", id, { plate: place.plate, lat: place.lat, lon: place.lon, spot: place.spot })
export const setStage = (id, stage) => cand("Adım", id, { stage: Math.max(0, Math.min(STAGES.length - 1, stage)), at: iso(TODAY) })
export const setDoc = (id, doc, on = true) => cand("Belge", id, { docs: { ...ops.get().cand[id]?.docs, [doc]: on } })
export const dropCandidate = (id) => cand("Aday", id, { out: true })
/** Son adım: bayi açılır, Ağ'da yeni ışık yanar (kimliği `b-${id}`) */
export const openShop = (id) => act("Açılış", { opened: { [id]: true } })
/** Sıradaki adım; son adımdaysa bayiyi açar */
export const advance = (id) => { const c = candidate(id); return c.stage >= STAGES.length - 1 ? openShop(id) : setStage(id, c.stage + 1) }

// Paket: deneme fiyatı (null: listeye dön)
export const setPrice = (pkgId, price) => act("Fiyat", { price: { [pkgId]: price ?? undefined } })

/** Bayi gözü: bütün seçiciler bu bayiye daralır (null: merkez) */
export const lookAs = (dealerId) => view.set((v) => ({ ...v, dealer: dealerId }))
