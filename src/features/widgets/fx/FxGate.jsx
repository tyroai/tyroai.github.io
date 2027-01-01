import { lazy, Suspense } from "react"

const FxWidget = lazy(() => import("./FxWidget"))

export function FxGate({ className }) {
  return (
    <Suspense fallback={<div className={className} />}>
      <FxWidget className={className} />
    </Suspense>
  )
}
