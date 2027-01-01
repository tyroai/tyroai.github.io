// TYRO içgörüleri: hepsi veriden hesaplanır, her biri tek eylem taşır. Çekirdek çalışıyor; "dosya" paketi zenginleştirir.
import { useMemo } from "react"
import { money } from "@tyro/ui"
import { bestBerth, useWatch } from "./model.js"
import { acceptEta, extendLaycan, moveBerth, nameVessel, nudge } from "./decisions.js"
import { draftFor } from "./drafts.js"
import { DAY, dayStart, fmtSpan, HOUR } from "./time.js"

const usd = (v) => money(v, "USD")

/** [{ id, ship, at, text, action }] → useLight().light(liste) */
export function insightsOf(w) {
  const out = [], of = (f) => w.ships.filter((s) => !s.handled && f(s))
  const put = (id, s, text, action) => out.push({ id: `${id}:${s.id}`, ship: s.id, at: `ship:${s.id}`, text, action })

  const swap = of((s) => s.stage === "wait").map((s) => [s, bestBerth(w, s)]).filter(([, b]) => b).sort((a, b) => b[1].saving - a[1].saving)[0]
  if (swap) put("berth", swap[0], `Berth ${swap[0].label} first in ${swap[0].to} and save ${usd(swap[1].saving)}.`, { label: "Move her up", done: "Berth line changed", run: () => moveBerth(swap[0].to, swap[1].ids, swap[0]) })

  const drift = of((s) => s.stage === "wait" && s.clock && !s.clock.over && s.risk.toCome > 0 && !s.nudged).sort((a, b) => a.clock.leftH - b.clock.leftH)[0]
  if (drift) put("drift", drift, `${drift.label} starts demurrage in ${fmtSpan(drift.clock.leftH * HOUR)}.`, { label: "Nudge the agent", done: `${drift.agent.name} nudged`, run: () => nudge(drift, draftFor(drift, "agent")) })

  const miss = of((s) => s.stage === "booked" && s.laycan && s.loadEta > s.laycan.to)[0]
  if (miss) { const days = Math.ceil((miss.loadEta - dayStart(miss.laycan.to)) / DAY); put("laycan", miss, `${miss.label} misses her laycan by ${days} ${days === 1 ? "day" : "days"}.`, { label: "Extend laycan", done: "Laycan extended", run: () => extendLaycan(miss, days + miss.laycan.extended) }) }

  const late = of((s) => s.report && !s.report.accepted)[0]
  if (late) put("eta", late, `${late.label} slips ${late.report.days} days. ${late.report.why}.`, { label: "Accept the new ETA", done: "ETA updated", run: () => acceptEta(late) })

  const open = of((s) => s.stage === "open").map((s) => [s, s.offers.find((o) => o.best)]).filter(([, o]) => o)[0]
  if (open) put("vessel", open[0], `${open[1].label} fits the ${open[0].label} laycan at the lowest freight.`, { label: "Name her", done: `${open[1].label} named`, run: () => nameVessel(open[0], open[1]) })

  const best = of((s) => s.despatch && s.stage === "berth" && !s.nudged).sort((a, b) => b.despatch.usd - a.despatch.usd)[0]
  if (best) put("despatch", best, `${best.label} earns ${usd(best.despatch.usd)} despatch, finishing ${fmtSpan(best.despatch.hours * HOUR)} early.`, { label: "Claim despatch", done: "Claim sent", run: () => nudge(best, draftFor(best, "despatch")) })
  return out
}

export function useInsights() {
  const w = useWatch()
  return useMemo(() => (w.state === "ready" ? insightsOf(w) : []), [w])
}
