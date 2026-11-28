import { lazy } from "react"

/** tyroEnergy sayfaları tembel parça: harita, grafik ve sayfa stilleri giriş paketine binmez. */
export const EnergyOverviewPage = lazy(() =>
  import("@/nonagro/pages/EnergyOverviewPage").then((m) => ({ default: m.EnergyOverviewPage })),
)
export const EnergyVesselsPage = lazy(() =>
  import("@/nonagro/pages/EnergyVesselsPage").then((m) => ({ default: m.EnergyVesselsPage })),
)
