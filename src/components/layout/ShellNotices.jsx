import { lazy, Suspense, useSyncExternalStore } from "react"
import { AnimatePresence } from "motion/react"
import { useSessionExpired } from "@/hooks/useSessionExpired"
import { slowCount, subscribeSlow } from "@/lib/slowRequests"
import { ServiceHealthBanner } from "./ServiceHealthBanner"
import { SessionExpiredBanner } from "./SessionExpiredBanner"

// Yalnız ERP gerçekten yavaşken iner (ilk paket bütçesi).
const ErpSlowBanner = lazy(() => import("./ErpSlowBanner"))

/**
 * Kabuğun her sayfadaki uyarıları, üst çubuğun altında: oturum dolduysa yalnız oturum şeridi (asıl
 * çare yeniden giriş; Microsoft'un yavaşlığını söylemek o an yanıltır), yoksa Microsoft 365 durumu
 * ve ERP'ye giden uzun süren istek (`lib/slowRequests`).
 */
export function ShellNotices() {
  const expired = useSessionExpired()
  const slow = useSyncExternalStore(subscribeSlow, slowCount, slowCount) > 0
  return (
    <>
      <SessionExpiredBanner />
      {!expired && <ServiceHealthBanner />}
      <Suspense fallback={null}>
        <AnimatePresence initial={false}>
          {!expired && slow && <ErpSlowBanner key="erp-slow" />}
        </AnimatePresence>
      </Suspense>
    </>
  )
}
