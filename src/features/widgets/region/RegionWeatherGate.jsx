import { lazy, Suspense } from "react"

const RegionWeatherWidget = lazy(() => import("./RegionWeatherWidget"))

export function RegionWeatherGate({ className }) {
  return (
    <Suspense fallback={<div className={className} />}>
      <RegionWeatherWidget className={className} />
    </Suspense>
  )
}
