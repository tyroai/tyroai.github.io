import { lazy, Suspense, useSyncExternalStore } from "react"
import { AnimatePresence } from "motion/react"
import { useSessionExpired } from "@/hooks/useSessionExpired"
import { slowCount, subscribeSlow } from "@/lib/slowRequests"
import { ServiceHealthBanner } from "./ServiceHealthBanner"
import { SessionExpiredBanner } from "./SessionExpiredBanner"

const ErpSlowBanner = lazy(() => import("./ErpSlowBanner"))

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
