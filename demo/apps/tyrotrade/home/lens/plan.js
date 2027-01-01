// Geminin sıradaki adımı: hangi düğme, ne yapar, denemesi ne gösterir. Mercek yalnız bunu çizer.
import { money } from "@tyro/ui"
import { bestBerth } from "../state/model.js"
import { acceptEta, decisions, extendLaycan, moveBerth, nameVessel } from "../state/decisions.js"
import { DAY, fmtDay, isoOf } from "../state/time.js"
import { modeOf } from "../state/modes.js"
import { days as span, tx } from "../state/words.js"

const choice = (slice, k, v) => ({ [slice]: { ...decisions.get()[slice], [k]: v } })
export const berthPatch = (port, ids) => choice("berth", port, ids)
export const laycanPatch = (ship, days) => choice("laycan", ship.id, { days })
/** Laycan'ı tutturmak için gereken toplam uzatma (gün) */
export const daysNeeded = (ship) => ship.laycan.extended + Math.max(0, Math.ceil((ship.loadEta - ship.laycan.to) / DAY))

const claim = () => tx("Despatch iste", "Claim despatch")
/** "Laycan closes 9 Jan": bildirim */
export const closes = (t, s = "ship") => tx(`${modeOf(s).Window} kapanışı ${fmtDay(t)}`, `${modeOf(s).Window} closes ${fmtDay(t)}`)

/** { label, tip, patch, run, done } ya da { label, letter } (mektup açar) · yoksa null */
export function planFor(w, ship, { offer, days } = {}) {
  const first = ship.needs[0], W = modeOf(ship)
  if (ship.stage === "open") {
    const o = ship.offers?.find((x) => x.name === offer)
    return o && { label: tx(`${o.label} ile anlaş`, `${ship.mode === "ship" ? "Name" : "Book"} ${o.label}`), off: !o.open, run: () => nameVessel(ship, o), done: tx(`${o.label} ile anlaşıldı`, `${o.label} ${ship.mode === "ship" ? "named" : "booked"}`) }
  }
  if (first?.act === "extendLaycan") {
    const d = days ?? daysNeeded(ship), more = d - ship.laycan.extended
    return { label: more > 0 ? tx(`${span(more)} uzat`, `Extend ${span(more)}`) : W.extend, off: more <= 0, patch: laycanPatch(ship, d), run: () => extendLaycan(ship, d), done: closes(ship.laycan.to + more * DAY, ship) }
  }
  if (first?.act === "acceptEta") return { label: tx(`Kabul et · ${fmtDay(ship.report.eta)}`, `Accept ${fmtDay(ship.report.eta)}`), patch: choice("eta", ship.id, { to: isoOf(ship.report.eta), from: isoOf(ship.eta) }), run: () => acceptEta(ship), done: tx(`Yeni varış ${fmtDay(ship.report.eta)}`, `ETA is now ${fmtDay(ship.report.eta)}`) }
  const berth = ship.stage === "wait" && bestBerth(w, ship)
  if (berth) return { label: berth.ids.indexOf(ship.id) ? tx("Öne al", "Berth earlier") : tx("İlk sıraya al", "Berth her first"), tip: tx(`${money(berth.saving, "USD")} kurtarır`, `Saves ${money(berth.saving, "USD")}`), patch: berthPatch(ship.to, berth.ids), run: () => moveBerth(ship.to, berth.ids, ship), done: tx("Rıhtım sırası değişti", "Berth line changed") }
  if (ship.stage === "done") return ship.despatch ? { label: claim(), letter: "despatch", calm: !!ship.nudged } : null
  if (ship.hold?.kind === "Documents" || first?.kind === "document") return { label: tx("Belgeyi iste", "Ask for it"), letter: "document", calm: !!ship.nudged }
  if (ship.stage === "berth" && ship.despatch) return { label: claim(), letter: "despatch", calm: !!ship.nudged }
  if (ship.stage === "booked") return { label: W.write, letter: "owner", calm: true }
  return { label: W.nudge, letter: "agent", calm: !first || !!ship.nudged }
}
/** Teklifler pencere çizimine */
export const offerLanes = (ship) => ship.offers.map((o) => ({ id: o.name, label: o.label, at: o.loadEta, delta: o.delta, total: o.deltaUsd, until: o.until, open: o.open }))
