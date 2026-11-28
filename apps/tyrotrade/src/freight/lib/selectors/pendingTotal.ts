import type { PendingPayments } from "./overview";

/**
 * Bekleyen BORÇ toplamı: girilmiş kalan bakiyelerin toplamı. `PendingPayments.totalUsd` başka bir
 * şeydir (kargo değeri); kart ve tyroEnergy Overview borcu buradan okur.
 */
export function pendingOutstandingTotal(pending: Pick<PendingPayments, "rows">): number {
  return pending.rows.reduce((sum, r) => sum + (r.balance ?? 0), 0);
}
