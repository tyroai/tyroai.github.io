import { lazy, Suspense } from "react"

const RadioStage = lazy(() => import("./RadioStage"))

export function TyroStageGate({ className }) {
  return (
    <Suspense fallback={<div className={className} />}>
      <RadioStage variant="card" className={className} />
    </Suspense>
  )
}
