// Kararlar: sahne anında değişir, her biri geri alınır, yenileyince durur, öteki sayfalar aynı şeyi gösterir.
// Her eylem o kararı geri alan işlevi döndürür: toast("…", { undo }).
import { createStore } from "@tyro/ui"
import { carrierOf, DECISIONS_KEY, localDay, offeredShip } from "@/lib/fixtures/fleet"
import { mirror } from "./mirror.js"
import { modeOf } from "./modes.js"
import { fmtDay, isoOf } from "./time.js"
import { days as span, tx } from "./words.js"

/** Hiç karar verilmemiş gün */
export const fresh = () => ({ day: localDay(), eta: {}, vessel: {}, berth: {}, laycan: {}, handled: {}, nudge: {}, log: [] })
export const decisions = createStore(fresh(), { key: DECISIONS_KEY })
// Kurgusal dünya her gün bugüne göre kurulur: dünkü kararlar bugünün seferlerine uymaz
if (decisions.get().day !== localDay()) decisions.set(fresh())
decisions.subscribe(() => mirror(decisions.get()))

/** slice[k] = v; kayıt defterine önceki değeriyle yazılır ki yenilemeden sonra da geri alınabilsin */
function decide(slice, k, v, ship, label) {
  const before = decisions.get()[slice][k]
  const entry = { key: `${slice}:${k}:${Date.now()}`, at: Date.now(), slice, k, ship, label, before: before ?? null }
  return decisions.commit((s) => ({ ...s, [slice]: { ...s[slice], [k]: v }, log: [...s.log, entry] }), label)
}

/** Gönderilen taslağın adı: bildirimde, kayıtta ve geri alırken aynı söz */
export const sent = (draft) => draft.kind === "despatch" ? tx("Despatch talebi gönderildi", "Despatch claim sent") : tx(`${draft.to} uyarıldı`, `${draft.to} nudged`)
/** Acenteye (belge, despatch, armatör) hazır taslağı gönderilmiş sayar. draft: bkz. drafts.js */
export const nudge = (ship, draft) => decide("nudge", ship.id, { kind: draft.kind, to: draft.to, at: Date.now() }, ship.id, sent(draft))
/** Bildirilen yeni varışı kabul eder. Bildirim yoksa null döner. */
export const acceptEta = (ship) => ship.report && !ship.report.accepted
  ? decide("eta", ship.id, { to: isoOf(ship.report.eta), from: isoOf(ship.eta) }, ship.id, tx(`Yeni varış ${fmtDay(ship.report.eta)}`, `ETA is now ${fmtDay(ship.report.eta)}`)) : null
/** Limandaki rıhtım sırası: gemi kimlikleri, baştan sona. Önizleme: berthPreview (model.js) */
export const moveBerth = (port, ids, ship) => decide("berth", port, ids, ship?.id ?? ids[0], tx(`${port} rıhtım sırası değişti`, `Berth line in ${port} changed`))
/** Ele alındı: gemi bekleyenler listesinden çıkar, sahnede ve parada kalır */
export const markHandled = (ship) => decide("handled", ship.id, Date.now(), ship.id, tx(`${ship.label} ele alındı`, `${ship.label} handled`))
/** Gemisi olmayan yüke teklif edilen gemiyi bağlar. offer: ship.offers öğesi */
export const nameVessel = (ship, offer) => decide("vessel", ship.id, {
  name: offer.name, ...offeredShip(offer.name, ship.mode), owner: carrierOf(ship.mode, offer.owner), delta: offer.delta, loadEta: isoOf(offer.loadEta), eta: isoOf(offer.eta),
}, ship.id, tx(`${offer.label} ile anlaşıldı`, `${offer.label} ${ship.mode === "ship" ? "named" : "booked"}`))
/** Laycan sonunu gün kadar uzatır (armatör ve satıcıyla) */
export const extendLaycan = (ship, days) => decide("laycan", ship.id, { days }, ship.id, tx(`${modeOf(ship).Window} ${span(days)} uzadı`, `${modeOf(ship).Window} extended ${span(days)}`))

/** Eski bir kararı kayıttan geri alır (yenilemeden sonra da). Aynı yerde daha yeni karar varsa önce o alınmalı → null */
export function revert(key) {
  const s = decisions.get(), e = s.log.find((x) => x.key === key)
  if (!e || s.log.findLast((x) => x.slice === e.slice && x.k === e.k) !== e) return null
  const slice = { ...s[e.slice] }
  if (e.before == null) delete slice[e.k]
  else slice[e.k] = e.before
  return decisions.commit({ ...s, [e.slice]: slice, log: s.log.filter((x) => x !== e) }, tx(`Geri alındı: ${e.label}`, `Undid: ${e.label}`))
}
/** Bir geminin kararları, yeniden eskiye */
export const decisionsOf = (log, id) => log.filter((e) => e.ship === id).reverse()
