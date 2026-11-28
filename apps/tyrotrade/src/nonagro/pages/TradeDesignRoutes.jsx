import { lazy } from "react"
import { useParams } from "react-router-dom"
import { useTradeDesign } from "@/hooks/useTradeDesign"
import { VesselSourceProvider } from "@/freight/data/vesselSource"
import { SurfaceContext } from "@/nonagro/surface"
import { EnergyOverviewPage, EnergyVesselsPage } from "./lazyPages"

const ClassicOverview = lazy(() =>
  import("@/freight/pages/DashboardPage").then((m) => ({ default: m.DashboardPage })),
)
const ClassicVessels = lazy(() =>
  import("@/freight/pages/ProjectsPage").then((m) => ({ default: m.ProjectsPage })),
)

/**
 * Trade'in E.M Bakış ve Sefer Takibi rotaları: Profil › Görünüm'deki seçime göre yeni tasarım
 * (tyroEnergy'deki sayfa, Trade'in verisiyle) ya da eski ekran. Sabit Giderler'de seçim sayfanın
 * içinde okunur (aynı sayfa, iki görünüm). Bkz. docs/features/trade-tasarim.md.
 */
export function TradeOverviewRoute() {
  if (useTradeDesign() === "classic") return <ClassicOverview />
  return (
    <SurfaceContext.Provider value="trade">
      <EnergyOverviewPage />
    </SurfaceContext.Provider>
  )
}

/**
 * `/vessels/:projectId` (uyarı, sohbet, arama ve dosyadaki "Tam kaydı aç" bağlantısı) her iki
 * tasarımda da seferin tam kaydını, yani eski ekranı açar: düzenleme ve gider dökümü oradadır.
 */
export function TradeVesselsRoute() {
  const { projectId } = useParams()
  const design = useTradeDesign()
  // Gemi planı kaynağı (ERP ↔ Power BI, yalnız tam yönetici) iki tasarımı da sarar; bkz. `vesselSource.ts`.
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
