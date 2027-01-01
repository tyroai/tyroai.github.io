import { lazy, Suspense } from "react"

const RadioDisc = lazy(() => import("./RadioDisc"))

export function TyroDiscGate({ className }) {
  return (
    <Suspense fallback={<div className={className} />}>
      <RadioDisc className={className} />
    </Suspense>
  )
}
