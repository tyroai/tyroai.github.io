import { lazy, Suspense } from "react"

const SavedSearchWidget = lazy(() => import("./SavedSearchWidget"))

export function SavedSearchGate({ className }) {
  return (
    <Suspense fallback={<div className={className} />}>
      <SavedSearchWidget className={className} />
    </Suspense>
  )
}
