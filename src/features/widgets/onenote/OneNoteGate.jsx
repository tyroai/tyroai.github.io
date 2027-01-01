import { lazy, Suspense } from "react"

const OneNoteWidget = lazy(() => import("./OneNoteWidget"))

export function OneNoteGate({ className }) {
  return (
    <Suspense fallback={<div className={className} />}>
      <OneNoteWidget className={className} />
    </Suspense>
  )
}
