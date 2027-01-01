import { DEFAULT_COLUMNS } from "@/freight/components/fixed-costs/columns";
import { formatNumber } from "@/freight/lib/format";


export interface CellColumn {
  field: string;
  labelKey: string;
}

export const TX_COLUMNS: readonly CellColumn[] = [
  { field: "invoiceDate", labelKey: "fc.col.invoiceDate" },
  { field: "createdDate", labelKey: "fc.col.createdDate" },
  { field: "dayDiff", labelKey: "fc.col.dayDiff" },
  { field: "voucher", labelKey: "fc.col.voucher" },
  { field: "party", labelKey: "fc.col.party" },
  { field: "description", labelKey: "fc.col.description" },
  { field: "amountUsd", labelKey: "fc.col.amount" },
];

export const TX_FULL_COLUMNS: readonly CellColumn[] = [
  { field: "invoiceDate", labelKey: "fc.col.invoiceDate" },
  { field: "createdDate", labelKey: "fc.col.createdDate" },
  { field: "dayDiff", labelKey: "fc.col.dayDiff" },
  { field: "companyName", labelKey: "fc.col.company" },
  { field: "account", labelKey: "fc.col.account" },
  { field: "category", labelKey: "fc.col.category" },
  { field: "voucher", labelKey: "fc.col.voucher" },
  { field: "party", labelKey: "fc.col.party" },
  { field: "description", labelKey: "fc.col.description" },
  { field: "createdBy", labelKey: "fc.col.createdBy" },
  { field: "amountUsd", labelKey: "fc.col.amount" },
];

export const TX_NUMERIC: ReadonlySet<string> = new Set(["invoiceDate", "createdDate", "dayDiff", "amountUsd"]);

export const PNL_FILTERABLE: ReadonlySet<string> = new Set([
  "costCenter",
  "category",
  "companyName",
  "voucher",
  "accountName",
  "party",
  "description",
]);

export const BUDGET_FILTERABLE: ReadonlySet<string> = new Set(["costCenter", "category", "monthLabel", "fiscalPeriod"]);

export const ACTUAL_FILTERABLE: ReadonlySet<string> = new Set(DEFAULT_COLUMNS.map((c) => c.field));

export function pnlCellColumns(singleMonth: boolean): CellColumn[] {
  return [
    { field: "group", labelKey: "fc.budget.col.group" },
    { field: "costCenter", labelKey: "fc.budget.col.costCenter" },
    { field: "category", labelKey: "fc.budget.col.category" },
    { field: "accountName", labelKey: "fc.col.accountName" },
    { field: "annualBudgetUsd", labelKey: "fc.pnl.col.annual" },
    { field: "periodBudgetUsd", labelKey: singleMonth ? "fc.pnl.col.budgetMonth" : "fc.pnl.col.budgetPeriod" },
    { field: "projectedUsd", labelKey: "fc.pnl.col.projected" },
    { field: "actualUsd", labelKey: "fc.pnl.col.actual" },
    { field: "varianceUsd", labelKey: "fc.pnl.col.variance" },
    { field: "variancePct", labelKey: "fc.pnl.col.variancePct" },
    ...TX_COLUMNS,
  ];
}

export function budgetCellColumns(planned: boolean): CellColumn[] {
  return [
    { field: "group", labelKey: "fc.budget.col.group" },
    { field: "fiscalPeriod", labelKey: "fc.budget.col.fiscalPeriod" },
    { field: "costCenter", labelKey: "fc.budget.col.costCenter" },
    { field: "category", labelKey: "fc.budget.col.category" },
    { field: "monthLabel", labelKey: "fc.budget.col.month" },
    { field: "periodBudgetUsd", labelKey: planned ? "fc.pnl.col.projected" : "fc.budget.col.period" },
    { field: "annualBudgetUsd", labelKey: "fc.budget.col.annual" },
    { field: "monthCount", labelKey: "fc.budget.col.month" },
  ];
}

export function actualCellColumns(): CellColumn[] {
  return [
    { field: "group", labelKey: "fc.budget.col.group" },
    { field: "costCenter", labelKey: "fc.col.costCenter" },
    { field: "accountName", labelKey: "fc.col.accountName" },
    { field: "amount", labelKey: "fc.pnl.col.actual" },
    ...TX_FULL_COLUMNS,
  ];
}

export const signedText = (value: number) => (value < 0 ? `(${formatNumber(-value)})` : formatNumber(value));
