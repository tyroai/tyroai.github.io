import { lazy } from "react"

export const EnergyOverviewPage = lazy(() =>
  import("@/nonagro/pages/EnergyOverviewPage").then((m) => ({ default: m.EnergyOverviewPage })),
)
export const EnergyVesselsPage = lazy(() =>
  import("@/nonagro/pages/EnergyVesselsPage").then((m) => ({ default: m.EnergyVesselsPage })),
)
