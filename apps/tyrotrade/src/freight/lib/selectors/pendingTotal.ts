import type { PendingPayments } from "./overview";

export function pendingOutstandingTotal(pending: Pick<PendingPayments, "rows">): number {
  return pending.rows.reduce((sum, r) => sum + (r.balance ?? 0), 0);
}
