import { clearExpenseOwnersCache } from "./expenseOwnersCache"

export function refreshAll(refreshErp) {
  clearExpenseOwnersCache()
  return refreshErp()
}
