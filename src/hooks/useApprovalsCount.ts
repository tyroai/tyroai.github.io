import { useEffect, useSyncExternalStore } from "react"
import { usePageAccess } from "@/hooks/usePageAccess"
import {
  getApprovalsSnap,
  loadApprovals,
  pendingOf,
  subscribeApprovals,
  type ApprovalsSnap,
} from "@/lib/approvals/store"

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

export function useApprovalsCount(): number {
  const list = useApprovalsList()
  return list.allowed ? pendingOf(list) : 0
}
