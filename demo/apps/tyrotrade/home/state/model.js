// Anasayfanın tek kaynağı. Seferler Trade'in kendi seçicilerinden gelir (Vessel Ops'la aynı), gemi listesi core.js'te kurulur.
import { createContext, createElement, useContext, useEffect, useMemo, useState } from "react"
import { useVesselOps } from "@/nonagro/vessels/useVesselOps"
import { fleetSummary } from "@/nonagro/vessels/fleet"
import { rank } from "@/nonagro/vessels/model"
import { buildShips } from "./core.js"
import { rankNeeds } from "./needs.js"
export { berthPreview, bestBerth } from "./berth.js"
import { decisions } from "./decisions.js"
import { changesOf, upcoming } from "./feed.js"
import { view } from "./view.js"
import { DAY, dayStart, wall } from "./time.js"

/** Vessel Ops'un varsayılan durumları; biz bitenleri de isteriz ama toplamları onlarsız karşılaştırırız */
const OPS = ["To Be Nominated", "Nominated", "Commenced"]
const withDone = (f) => ({ ...f, voyageStatuses: new Set([...OPS, "Completed"]) })

/** Trade seferi → core'un beklediği satır */
export const toLeg = (v, ready) => ({
  no: v.no, vessel: v.vessel, segment: v.segment, product: v.cargo.productName, from: v.from, to: v.to, tons: v.cargo.tons, dates: v.dates,
  demUsd: ready ? v.exposure?.demUsd ?? 0 : null, detUsd: ready ? v.exposure?.detUsd ?? 0 : 0, payUsd: v.exposure?.payUsd ?? 0, docDate: v.payment?.docDate ?? null, est: v.est, costs: v.project.costEstimateLines ?? [],
})

const add = (list, f) => list.reduce((a, x) => a + f(x), 0)
/** Kahraman rakam ve parçaları */
export function totals(ships) {
  const live = ships.filter((s) => s.stage !== "done")
  const hot = live.filter((s) => s.risk.total > 0).sort((a, b) => b.risk.total - a.risk.total)
  return {
    soFar: add(live, (s) => s.risk.soFar), toCome: add(live, (s) => s.risk.toCome), total: add(live, (s) => s.risk.total), perDay: add(live, (s) => s.risk.perDay), unpaid: add(live, (s) => s.unpaid),
    ships: hot, live: live.length, waiting: live.filter((s) => s.stage === "wait").length, over: live.filter((s) => s.clock?.over).length, atSea: live.filter((s) => s.stage === "sea").length, open: live.filter((s) => s.stage === "open").length,
    tons: add(live, (s) => s.tons),
  }
}

const Ctx = createContext(null)
/** Bütün bileşenler: const { ships, byId, needs, money, … } = useWatch() */
export const useWatch = () => useContext(Ctx)
export const WatchProvider = ({ value, children }) => createElement(Ctx.Provider, { value }, children)

/** Yalnız Home çağırır. state: "ready" | "loading" | "empty" | "error" | "locked" */
export function useWatchSource() {
  const ops = useVesselOps(withDone, true) // true: gemi dışındaki türler de
  const d = decisions.use(), v = view.use()
  const [now, tick] = useState(() => wall())
  useEffect(() => { const id = setInterval(() => tick(wall()), 60000); return () => clearInterval(id) }, [])
  const ready = ops.exposureState === "ready"
  const legs = useMemo(() => ops.voyages.map((x) => toLeg(x, ready)), [ops.voyages, ready])
  const ships = useMemo(() => buildShips(legs, d, now), [legs, d, now])
  const fleet = useMemo(() => fleetSummary(rank(ops.voyages.filter((x) => x.project.deliveryMode === "Gemi" && OPS.includes(x.project.vesselPlan?.vesselStatus)), ops.today), ops.today), [ops.voyages, ops.today])
  return useMemo(() => {
    const today = dayStart(now)
    return {
      state: ops.noScope ? "locked" : ops.exposureState === "error" ? "error" : ops.isEmpty ? "empty" : !ships.length ? (ops.voyages.length ? "empty" : "loading") : "ready",
      retry: ops.refreshExposure, now, today, span: { from: today - (v.weeks === 6 ? 14 : 42) * DAY, to: today + (v.weeks === 6 ? 28 : 56) * DAY },
      ships, byId: Object.fromEntries(ships.flatMap((s) => [[s.id, s], ...s.nos.map((n) => [n, s])])), needs: rankNeeds(ships), money: totals(ships), changes: changesOf(ships, now), log: d.log, fleet, berths: d.berth,
      /** Karar denemesi: aynı seferler, değiştirilmiş kararlarla */
      whatIf: (patch) => buildShips(legs, { ...d, ...patch }, now),
    }
  }, [ships, fleet, now, v.weeks, d, legs, ops.noScope, ops.exposureState, ops.isEmpty, ops.today]) // eslint-disable-line
}

/** Ekrandaki gemiler: pencere, risk süzgeci ve dizilim. → [{ key, label, ships }] (limana göre: gruplu) */
export function rowsOf(w, v) {
  const list = w.ships.filter((s) => s.t1 > w.span.from && s.t0 < w.span.to && (!v.risk || s.needs.length || s.risk.total > 0))
  if (v.group !== "port") return [{ key: "all", label: null, ships: list }]
  const ports = new Map()
  for (const s of list) ports.set(s.to, [...(ports.get(s.to) ?? []), s])
  return [...ports].map(([port, ships]) => ({ key: port, label: port, ships: ships.sort((a, b) => a.berthAt - b.berthAt) })).sort((a, b) => b.ships.length - a.ships.length || a.label.localeCompare(b.label))
}

/** Önümüzdeki günler (şerit) */
export const daysAhead = (w, days = 10) => upcoming(w.ships, w.now, days)
