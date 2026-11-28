import { lazy, Suspense } from "react"

const IettWidget = lazy(() => import("./IettWidget"))

/** İETT kartı kendi parçasında iner: kartı eklemeyenin açılış paketine girmez. */
export function IettGate({ className, ctx }) {
  return (
    <Suspense fallback={<div className={className} />}>
      <IettWidget className={className} ctx={ctx} />
    </Suspense>
  )
}
