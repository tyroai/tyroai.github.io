export function alertsScale(items) {
  return Math.max(0, ...items.map((a) => Math.max(a.actualUsd || 0, a.budgetUsd || 0)))
}
