import { awaitsMe, urgencyOf } from "./model"
import type { Approval } from "./types"


const RANK = { overdue: 0, stale: 1, fresh: 2 } as const

export function pendingFirst(items: readonly Approval[], now: Date): Approval[] {
  const at = (i: Approval) => i.assigned?.getTime() ?? 0
  return items
    .filter(awaitsMe)
    .sort((a, b) => RANK[urgencyOf(a, now)] - RANK[urgencyOf(b, now)] || at(a) - at(b))
}

export function canQuickApprove(item: Approval): boolean {
  return !item.returned && item.actions.includes("Approve")
}

export const approvalHref = (item: Pick<Approval, "id">) =>
  `/approvals?open=${encodeURIComponent(item.id)}`
