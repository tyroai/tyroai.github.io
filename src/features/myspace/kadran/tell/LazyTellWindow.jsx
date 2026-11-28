import { lazy, Suspense } from "react"

const TellWindow = lazy(() => import("./TellWindow"))

/**
 * Kürenin "TYRO'ya anlat" penceresi tembel: okuyucular ve Self Servis/Takvim'in çipleri ilk pakete
 * girmez. Çağıran ilk açılıştan sonra çizili tutar (kapanış hareketi oynasın; `useTellWindow`).
 */
export function LazyTellWindow(props) {
  return (
    <Suspense fallback={null}>
      <TellWindow {...props} />
    </Suspense>
  )
}
