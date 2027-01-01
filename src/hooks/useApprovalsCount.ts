import { useEffect, useSyncExternalStore } from "react"
import { usePageAccess } from "@/hooks/usePageAccess"
import {
  getApprovalsSnap,
  loadApprovals,
  pendingOf,
  subscribeApprovals,
  type ApprovalsSnap,
} from "@/lib/approvals/store"

/**
 * Onaylarım'ın ortak listesi, sayfanın dışındaki yüzeyler için (kenar çubuğu rozeti, bildirim
 * çanı, Kadran). Kapı kancanın içinde: sayfayı açamayan kişi için istek hiç atılmaz. Açılışta ve
 * sekmeye dönünce liste bayatsa (15 dk) okunur (`lib/approvals/store`).
 */
export function useApprovalsList(): ApprovalsSnap & { allowed: boolean } {
  const allowed = Boolean(usePageAccess().approvals)
  const snap = useSyncExternalStore(subscribeApprovals, getApprovalsSnap, getApprovalsSnap)

  useEffect(() => {
    if (!allowed) return undefined
    void loadApprovals()
    const onVisible = () => {
      if (document.visibilityState === "visible") void loadApprovals()
    }
    document.addEventListener("visibilitychange", onVisible)
    return () => document.removeEventListener("visibilitychange", onVisible)
  }, [allowed])

  return { ...snap, allowed }
}

/** Onaylarım rozeti: onayına düşen iş sayısı (geri dönenler sayılmaz). */
export function useApprovalsCount(): number {
  const list = useApprovalsList()
  return list.allowed ? pendingOf(list) : 0
}
