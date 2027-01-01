export type FcLabelVariant = "budget" | "planned";

export const PLANNED_LABEL_KEYS: Readonly<Record<string, string>> = {
  "fc.budget.col.monthly": "fc.planned.col.monthly",
  "fc.budget.col.period": "fc.planned.col.period",
  "fc.budget.col.annual": "fc.planned.col.annual",
  "fc.budget.col.annual.note": "fc.planned.col.annual.note",
  "fc.budget.stat.total": "fc.planned.stat.total",
  "fc.budget.stat.total.hint": "fc.planned.stat.total.hint",
  "fc.budget.stat.annual": "fc.planned.stat.annual",
  "fc.budget.stat.annual.label": "fc.planned.stat.annual.label",
  "fc.budget.stat.rows": "fc.planned.stat.rows",
  "fc.budget.stat.rows.hint": "fc.planned.stat.rows.hint",
  "fc.budget.stat.centers.hint": "fc.planned.stat.centers.hint",
  "fc.pnl.col.budgetPeriod.hint": "fc.planned.col.periodTotal.hint",
  "fc.col.budget.note": "fc.planned.col.note",
  "fc.kpi.meter.annualShare": "fc.planned.kpi.meter.annualShare",
  "fc.budget.empty": "fc.planned.empty",
  "fc.budget.snapped": "fc.planned.snapped",
  "fc.budget.mobileNote": "fc.planned.mobileNote",
};

export function variantKey(variant: FcLabelVariant, key: string): string {
  if (variant !== "planned") return key;
  return PLANNED_LABEL_KEYS[key] ?? key;
}
