import { lazy, Suspense } from "react"

const IettWidget = lazy(() => import("./IettWidget"))

export function IettGate({ className, ctx }) {
  return (
    <Suspense fallback={<div className={className} />}>
      <IettWidget className={className} ctx={ctx} />
    </Suspense>
  )
}
