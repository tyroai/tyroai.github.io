import { lazy } from "react"
import { useParams } from "react-router-dom"
import { useTradeDesign } from "@/hooks/useTradeDesign"
import { VesselSourceProvider } from "@/freight/data/vesselSource"
import { ExposureSourceProvider } from "@/freight/data/exposureSource"
import { SurfaceContext } from "@/nonagro/surface"
import { EnergyOverviewPage, EnergyVesselsPage } from "./lazyPages"

const ClassicOverview = lazy(() =>
  import("@/freight/pages/DashboardPage").then((m) => ({ default: m.DashboardPage })),
)
const ClassicVessels = lazy(() =>
  import("@/freight/pages/ProjectsPage").then((m) => ({ default: m.ProjectsPage })),
)

export function TradeOverviewRoute() {
  const classic = useTradeDesign() === "classic"
  return (
    <ExposureSourceProvider>
      {classic ? (
        <ClassicOverview />
      ) : (
        <SurfaceContext.Provider value="trade">
          <EnergyOverviewPage />
        </SurfaceContext.Provider>
      )}
    </ExposureSourceProvider>
  )
}

export function TradeVesselsRoute() {
  const { projectId } = useParams()
  const design = useTradeDesign()
  return (
    <VesselSourceProvider>
      {design === "classic" || projectId ? (
        <ClassicVessels />
      ) : (
        <SurfaceContext.Provider value="trade">
          <EnergyVesselsPage />
        </SurfaceContext.Provider>
      )}
    </VesselSourceProvider>
  )
}
