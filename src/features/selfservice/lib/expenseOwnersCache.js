import { createSessionCache } from "@/lib/sessionCache"

export const ownersCache = createSessionCache({
  ttlMs: 60 * 60 * 1000,
  maxEntries: 1,
  name: "expenseOwners",
})

export function clearExpenseOwnersCache() {
  ownersCache.clear()
}
