import type { Project } from "@/freight/lib/dataverse/entities";
import { selectEstimateTotal } from "./project";


export interface ProjectPL {
  salesTotal: number;
  purchaseTotal: number;
  expenseTotal: number;
  pl: number;
  marginPct: number | null;
  currency: string | undefined;
}

export function selectSalesTotal(p: Pick<Project, "lines">): number {
  let total = 0;
  for (const l of p.lines) {
    if (l.unitPrice > 0 && l.quantityKg > 0) {
      total += (l.quantityKg / 1000) * l.unitPrice;
    }
  }
  return total;
}

export function selectPurchaseTotal(p: Pick<Project, "lines">): number {
  let total = 0;
  for (const l of p.lines) {
    const pp = l.purchasePrice ?? 0;
    if (pp > 0 && l.quantityKg > 0) {
      total += (l.quantityKg / 1000) * pp;
    }
  }
  return total;
}

export function selectExpenseTotal(
  p: Pick<Project, "costEstimate">
): number {
  return selectEstimateTotal(p);
}

export function selectProjectPL(
  p: Pick<Project, "lines" | "costEstimate" | "currency">
): ProjectPL {
  const salesTotal = selectSalesTotal(p);
  const purchaseTotal = selectPurchaseTotal(p);
  const expenseTotal = selectExpenseTotal(p);
  const pl = salesTotal - purchaseTotal - expenseTotal;
  const marginPct = salesTotal > 0 ? (pl / salesTotal) * 100 : null;
  const currency = p.lines[0]?.currency ?? p.currency ?? undefined;
  return { salesTotal, purchaseTotal, expenseTotal, pl, marginPct, currency };
}
