import type { FixedCostRow } from "@/freight/lib/dataverse/fixedCosts";

export function foldTr(s: string): string {
  return s.toLocaleLowerCase("tr").replace(/ı/g, "i");
}

export type FixedCostField = keyof FixedCostRow;

export interface FixedCostColumn {
  field: FixedCostField;
  labelKey: string;
  align?: "right";
  wide?: boolean;
  width: number;
}

export const DEFAULT_COLUMNS: readonly FixedCostColumn[] = [
  { field: "companyName", labelKey: "fc.col.company", wide: true, width: 230 },
  { field: "account", labelKey: "fc.col.account", width: 130 },
  { field: "category", labelKey: "fc.col.category", width: 190 },
  { field: "accountName", labelKey: "fc.col.accountName", wide: true, width: 210 },
  { field: "voucher", labelKey: "fc.col.voucher", width: 160 },
  { field: "costCenter", labelKey: "fc.col.costCenter", width: 190 },
  { field: "amountUsd", labelKey: "fc.col.amount", align: "right", width: 140 },
  { field: "description", labelKey: "fc.col.description", wide: true, width: 300 },
  { field: "invoiceDate", labelKey: "fc.col.invoiceDate", width: 120 },
  { field: "createdDate", labelKey: "fc.col.createdDate", width: 120 },
  { field: "dayDiff", labelKey: "fc.col.dayDiff", align: "right", width: 100 },
  { field: "createdBy", labelKey: "fc.col.createdBy", width: 130 },
  { field: "party", labelKey: "fc.col.party", wide: true, width: 210 },
];

export const ROW_NUMBER_WIDTH = 56;

const BY_FIELD = new Map(DEFAULT_COLUMNS.map((c) => [c.field, c]));

const ORDER_KEY = "tyrotrade-fixedcosts-columns-v1";

export function readColumnOrder(): FixedCostField[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(ORDER_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) as FixedCostField[] : [];
  } catch {
    return [];
  }
}

export function writeColumnOrder(fields: FixedCostField[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(ORDER_KEY, JSON.stringify(fields));
  } catch {
  }
}

export function clearColumnOrder(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(ORDER_KEY);
  } catch {
  }
}

export function applyColumnOrder(order: readonly string[]): FixedCostColumn[] {
  if (!order.length) return [...DEFAULT_COLUMNS];
  const seen = new Set<string>();
  const ordered: FixedCostColumn[] = [];
  for (const field of order) {
    const col = BY_FIELD.get(field as FixedCostField);
    if (col && !seen.has(field)) {
      seen.add(field);
      ordered.push(col);
    }
  }
  for (const col of DEFAULT_COLUMNS) {
    if (!seen.has(col.field)) ordered.push(col);
  }
  return ordered;
}

export function isDefaultOrder(columns: readonly FixedCostColumn[]): boolean {
  return (
    columns.length === DEFAULT_COLUMNS.length &&
    columns.every((c, i) => c.field === DEFAULT_COLUMNS[i].field)
  );
}


const KPI_KEY = "tyrotrade-fixedcosts-kpi-v1";

export function readKpiVisible(): boolean {
  if (typeof window === "undefined") return true;
  try {
    return window.localStorage.getItem(KPI_KEY) !== "0";
  } catch {
    return true;
  }
}

export function writeKpiVisible(visible: boolean): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KPI_KEY, visible ? "1" : "0");
  } catch {
  }
}
