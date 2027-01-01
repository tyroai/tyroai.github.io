import { lazy, Suspense } from "react"

const TranslateWidget = lazy(() => import("./TranslateWidget"))

export function TranslateGate({ className }) {
  return (
    <Suspense fallback={<div className={className} />}>
      <TranslateWidget className={className} />
    </Suspense>
  )
}
