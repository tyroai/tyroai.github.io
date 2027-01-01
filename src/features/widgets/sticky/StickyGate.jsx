import { lazy, Suspense } from "react"

const StickyWidget = lazy(() => import("./StickyWidget"))

export function StickyGate({ className }) {
  return (
    <Suspense fallback={<div className={className} />}>
      <StickyWidget className={className} />
    </Suspense>
  )
}
