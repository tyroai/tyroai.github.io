// Geminin sıradaki adımı: hangi düğme, ne yapar, denemesi ne gösterir. Mercek yalnız bunu çizer.
import { money } from "@tyro/ui"
import { bestBerth } from "../state/model.js"
import { acceptEta, decisions, extendLaycan, moveBerth, nameVessel } from "../state/decisions.js"
import { DAY, fmtDay, isoOf } from "../state/time.js"

const choice = (slice, k, v) => ({ [slice]: { ...decisions.get()[slice], [k]: v } })
export const berthPatch = (port, ids) => choice("berth", port, ids)
export const laycanPatch = (ship, days) => choice("laycan", ship.id, { days })
/** Laycan'ı tutturmak için gereken toplam uzatma (gün) */
export const daysNeeded = (ship) => ship.laycan.extended + Math.max(0, Math.ceil((ship.loadEta - ship.laycan.to) / DAY))

/** { label, tip, patch, run, done } ya da { label, letter } (mektup açar) · yoksa null */
export function planFor(w, ship, { offer, days } = {}) {
  const first = ship.needs[0]
  if (ship.stage === "open") {
    const o = ship.offers?.find((x) => x.name === offer)
    return o && { label: `Name ${o.label}`, off: !o.open, run: () => nameVessel(ship, o), done: `${o.label} named` }
  }
  if (first?.act === "extendLaycan") {
    const d = days ?? daysNeeded(ship), more = d - ship.laycan.extended
    return { label: more > 0 ? `Extend ${more} ${more === 1 ? "day" : "days"}` : "Extend laycan", off: more <= 0, patch: laycanPatch(ship, d), run: () => extendLaycan(ship, d), done: `Laycan closes ${fmtDay(ship.laycan.to + more * DAY)}` }
  }
  if (first?.act === "acceptEta") return { label: `Accept ${fmtDay(ship.report.eta)}`, patch: choice("eta", ship.id, { to: isoOf(ship.report.eta), from: isoOf(ship.eta) }), run: () => acceptEta(ship), done: `ETA is now ${fmtDay(ship.report.eta)}` }
  const berth = ship.stage === "wait" && bestBerth(w, ship)
  if (berth) return { label: `Berth ${berth.ids.indexOf(ship.id) ? "earlier" : "her first"}`, tip: `Saves ${money(berth.saving, "USD")}`, patch: berthPatch(ship.to, berth.ids), run: () => moveBerth(ship.to, berth.ids, ship), done: "Berth line changed" }
  if (ship.stage === "done") return ship.despatch ? { label: "Claim despatch", letter: "despatch", calm: !!ship.nudged } : null
  if (ship.hold?.kind === "Documents" || first?.kind === "document") return { label: "Ask for it", letter: "document", calm: !!ship.nudged }
  if (ship.stage === "berth" && ship.despatch) return { label: "Claim despatch", letter: "despatch", calm: !!ship.nudged }
  if (ship.stage === "booked") return { label: "Write to owner", letter: "owner", calm: true }
  return { label: "Nudge the agent", letter: "agent", calm: !first || !!ship.nudged }
}
/** Teklifler pencere çizimine */
export const offerLanes = (ship) => ship.offers.map((o) => ({ id: o.name, label: o.label, at: o.loadEta, delta: o.delta, total: o.deltaUsd, until: o.until, open: o.open }))
