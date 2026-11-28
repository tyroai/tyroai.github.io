import { lazy, Suspense } from "react"
import { Routes, Route, Navigate } from "react-router-dom"
import { NotFound } from "@/components/common/NotFound"
import { CBOT_HOME } from "@/cbot/routes"
import "@/cbot/ui/cbot.css"

const page = (loader, name) => lazy(() => loader().then((m) => ({ default: m[name] })))

const DashboardPage = page(() => import("@/cbot/pages/DashboardPage"), "DashboardPage")
const ProductsPage = page(() => import("@/cbot/pages/ProductsPage"), "ProductsPage")
const CropMapPage = page(() => import("@/cbot/pages/CropMapPage"), "CropMapPage")
const CalendarPage = page(() => import("@/cbot/pages/CalendarPage"), "CalendarPage")
const WasdePage = page(() => import("@/cbot/pages/WasdePage"), "WasdePage")
const ExportSalesPage = page(() => import("@/cbot/pages/ExportSalesPage"), "ExportSalesPage")
const ExportInspectionsPage = page(() => import("@/cbot/pages/ExportInspectionsPage"), "ExportInspectionsPage")
const CotPage = page(() => import("@/cbot/pages/CotPage"), "CotPage")

/** `/cbot/*` altındaki sayfalar. İzin kapısı `App.jsx`te dışarıda; stil kökü (`.cbot-root`) burada. */
export function CbotRoutes() {
  return (
    <div className="cbot-root">
      <Suspense fallback={<div aria-hidden="true" className="cbot-skel" style={{ margin: "1.5rem", flex: 1 }} />}>
        <Routes>
          <Route index element={<Navigate to={CBOT_HOME} replace />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="products" element={<ProductsPage />} />
          <Route path="crop-map" element={<CropMapPage />} />
          <Route path="calendar" element={<CalendarPage />} />
          <Route path="wasde" element={<WasdePage />} />
          <Route path="export-sales" element={<ExportSalesPage />} />
          <Route path="export-inspections" element={<ExportInspectionsPage />} />
          <Route path="cot" element={<CotPage />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </div>
  )
}
