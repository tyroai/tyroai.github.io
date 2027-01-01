import type { BudgetCostRow } from "@/freight/lib/dataverse/budgetCosts";
import { monthLabel } from "@/freight/lib/dataverse/budgetCosts";
import { categoryLabel } from "@/freight/data/expenseCategoryLabels";
import { costCenterLabel } from "@/freight/data/costCenterLabels";
import { getNumberLocale } from "@/lib/numberLocale";

export type BudgetField = keyof BudgetCostRow | "monthLabel" | "description";

export interface BudgetColumn {
  field: BudgetField;
  labelKey: string;
  align?: "right";
  wide?: boolean;
  width: number;
}

export const BUDGET_COLUMNS: readonly BudgetColumn[] = [
  { field: "companyName", labelKey: "fc.budget.col.company", wide: true, width: 230 },
  { field: "costCenter", labelKey: "fc.budget.col.costCenter", width: 210 },
  { field: "category", labelKey: "fc.budget.col.category", width: 200 },
  { field: "monthLabel", labelKey: "fc.budget.col.month", width: 110 },
  { field: "monthlyBudgetUsd", labelKey: "fc.budget.col.monthly", align: "right", width: 150 },
  { field: "annualBudgetUsd", labelKey: "fc.budget.col.annual", align: "right", width: 150 },
  { field: "fiscalPeriod", labelKey: "fc.budget.col.fiscalPeriod", width: 110 },
];

const PLANNED_LABELS: Record<string, string> = {
  monthlyBudgetUsd: "fc.planned.col.monthly",
  annualBudgetUsd: "fc.planned.col.annual",
};
export const PLANNED_COLUMNS: readonly BudgetColumn[] = [
  ...BUDGET_COLUMNS.map((c) =>
    PLANNED_LABELS[c.field] ? { ...c, labelKey: PLANNED_LABELS[c.field] } : c,
  ),
  { field: "description", labelKey: "fc.planned.col.description", wide: true, width: 260 },
];

function formatUsd(n: number): string {
  return new Intl.NumberFormat(getNumberLocale(), {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n);
}

export function budgetCellText(
  row: BudgetCostRow,
  field: BudgetField,
  locale: string,
): string {
  if (field === "monthLabel") return monthLabel(row.monthKey, locale);
  if (field === "category") return categoryLabel(row.category);
  if (field === "costCenter") return costCenterLabel(row.costCenter);
  const value = (row as BudgetCostRow & { description?: string })[
    field as keyof BudgetCostRow | "description"
  ];
  if (field === "monthlyBudgetUsd" || field === "annualBudgetUsd") {
    return formatUsd(value as number);
  }
  return String(value ?? "").trim();
}
