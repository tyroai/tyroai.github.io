import { lazy, Suspense } from "react"

const RmPulseWidget = lazy(() => import("./RmPulseWidget"))

export function RmPulseGate({ className }) {
  return (
    <Suspense fallback={<div className={className} />}>
      <RmPulseWidget className={className} />
    </Suspense>
  )
}
