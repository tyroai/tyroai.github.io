import type { Project } from "@/freight/lib/dataverse/entities";

export interface RealizedPLAggregate {
  /** Σ realized P&L (USD) across contributing projects. */
  pl: number;
  /** Σ realized invoiced sales (USD) — the margin denominator. */
  salesUsd: number;
  /** pl / salesUsd × 100; 0 when there are no realized sales. */
  marginPct: number;
  /** Projects that carried a realized signal and contributed. */
  contributingCount: number;
}

/**
 * Realized (gerçekleşen) net P&L rollup across a project set — the
 * headline twin of `aggregateEstimatedPL`, matching BudgetSalesCard:
 *   realizedSalesUsd − realizedPurchaseUsd − realizedExpenseUsd
 * A project contributes only when it has a realized signal (invoiced
 * sales, a vendor invoice, or a realized-expense row); the caller gates
 * the whole figure on rollup coverage before showing it.
 */
/**
 * Tek projenin gerçekleşen K&Z'si; proje henüz gerçekleşmiş sayılmıyorsa `null`. İKİ taraf da
 * (satış ve alım) kayda geçmiş olmalı: yarım kalmış bir sefer (alındı, satılmadı) yoksa alım
 * tutarı kadar hayali bir zarar yazardı.
 */
export function realizedProjectPL(
  p: Pick<Project, "projectNo" | "salesActualUsd" | "purchaseActualUsd">,
  realizedExpenseByProject: Map<string, number>
): { pl: number; salesUsd: number } | null {
  const salesUsd = p.salesActualUsd ?? 0;
  const purchaseUsd = p.purchaseActualUsd ?? 0;
  if (!(salesUsd > 0 && purchaseUsd > 0)) return null;
  return { pl: salesUsd - purchaseUsd - (realizedExpenseByProject.get(p.projectNo) ?? 0), salesUsd };
}

export function aggregateRealizedPL(
  projects: Project[],
  realizedExpenseByProject: Map<string, number>
): RealizedPLAggregate {
  let pl = 0;
  let salesUsd = 0;
  let contributingCount = 0;
  for (const p of projects) {
    const one = realizedProjectPL(p, realizedExpenseByProject);
    if (!one) continue;
    pl += one.pl;
    salesUsd += one.salesUsd;
    contributingCount++;
  }
  const marginPct = salesUsd > 0 ? (pl / salesUsd) * 100 : 0;
  return { pl, salesUsd, marginPct, contributingCount };
}

export interface RealizedProjectRow {
  p: Project;
  plUsd: number;
  salesUsd: number;
  purchaseUsd: number;
  expenseUsd: number;
  marginPct: number | null;
}

/**
 * Dönem dökümünün satırları: satış, alım ya da gideri olan her proje, K&Z yüksekten düşüğe.
 * E.M Bakış'ın dönem çekmecesi ve tyroEnergy Overview aynı listeyi okur.
 */
export function realizedProjectRows(
  projects: Project[],
  realizedExpenseByProject: Map<string, number>
): RealizedProjectRow[] {
  return projects
    .map((p) => {
      const salesUsd = p.salesActualUsd ?? 0;
      const purchaseUsd = p.purchaseActualUsd ?? 0;
      const expenseUsd = realizedExpenseByProject.get(p.projectNo) ?? 0;
      const plUsd = salesUsd - purchaseUsd - expenseUsd;
      return { p, plUsd, salesUsd, purchaseUsd, expenseUsd, marginPct: salesUsd > 0 ? (plUsd / salesUsd) * 100 : null };
    })
    .filter((r) => r.salesUsd !== 0 || r.purchaseUsd !== 0 || r.expenseUsd !== 0)
    .sort((a, b) => b.plUsd - a.plUsd);
}
