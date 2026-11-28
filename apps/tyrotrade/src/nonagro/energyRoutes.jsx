import { Route } from "react-router-dom"
import { PERMISSIONS, PERMISSION_LABEL_KEY, ROUTE_ALSO } from "@/access"
import { EnergyIndex } from "@/nonagro/EnergyIndex"
import { EnergyOverviewPage, EnergyVesselsPage } from "@/nonagro/pages/lazyPages"
import { ENERGY_OVERVIEW_ENABLED } from "@/nonagro/routes"

/**
 * tyroEnergy (eski tyroNonAgro) rotaları; `App.jsx`'in `<Routes>` içine dizi olarak girer.
 * Bölüm izni yalnız bölümü açar; her sayfayı Trade'deki aynı ekranın izni açar (`ROUTE_ALSO`:
 * Overview → E.M Bakış, Vessel Ops → Sefer Takibi, Sabit Giderler → Sabit Giderler). Kapalı
 * Overview'un ve eski `/nonagro` adresleri bölümün girişine, yani kişinin menüde açabildiği ilk
 * sayfaya yönlenir (`EnergyIndex`).
 */
export function energyRoutes({ Guarded, FixedCostsPage }) {
  const page = (routeId, element) => {
    const screen = ROUTE_ALSO[routeId]
    return (
      <Guarded permission={PERMISSIONS.NONAGRO_VIEW} labelKey="nonagro.title">
        <Guarded permission={screen} labelKey={PERMISSION_LABEL_KEY[screen]}>
          {element}
        </Guarded>
      </Guarded>
    )
  }
  return [
    <Route key="index" path="/energy" element={<EnergyIndex />} />,
    <Route key="legacy" path="/nonagro/*" element={<EnergyIndex />} />,
    <Route
      key="overview"
      path="/energy/overview"
      element={ENERGY_OVERVIEW_ENABLED ? page("nonagro-overview", <EnergyOverviewPage />) : <EnergyIndex />}
    />,
    <Route key="vessels" path="/energy/vessel-ops" element={page("nonagro-vessels", <EnergyVesselsPage />)} />,
    <Route key="fixed-costs" path="/energy/fixed-costs" element={page("nonagro-fixed-costs", <FixedCostsPage />)} />,
  ]
}
