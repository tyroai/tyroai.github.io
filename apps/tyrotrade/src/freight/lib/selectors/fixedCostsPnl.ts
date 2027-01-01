import type { FixedCostRow } from "@/freight/lib/dataverse/fixedCosts";
import type { BudgetCostRow } from "@/freight/lib/dataverse/budgetCosts";
import { costCenterLabel } from "@/freight/data/costCenterLabels";
import { normKey } from "@/freight/lib/keyNorm";
import type { PlannedCostRow } from "@/freight/lib/dataverse/plannedCosts";

export interface PnlAmounts {
  annualBudgetUsd: number;
  periodBudgetUsd: number;
  actualUsd: number;
  projectedUsd: number;
  varianceUsd: number;
  variancePct: number | null;
}

export interface PnlCategoryNode extends PnlAmounts {
  key: string;
  category: string;
  rows: FixedCostRow[];
  matchedRows?: FixedCostRow[];
  planRows: PlannedCostRow[];
}

export interface PnlCenterNode extends PnlAmounts {
  key: string;
  costCenter: string;
  categories: PnlCategoryNode[];
  transactionCount: number;
  hasBudget: boolean;
  hasActual: boolean;
}

export function isOverspent(c: PnlCenterNode): boolean {
  return c.varianceUsd < 0;
}

export interface PnlSummary {
  centers: PnlCenterNode[];
  totals: PnlAmounts;
  overspendCount: number;
  topOverspend: string;
  transactionCount: number;
  budgetMissing: boolean;
}

export function hasPeriodBudget(budget: number): boolean {
  return Math.abs(budget) >= 1;
}

export function variancePctOf(budget: number, variance: number): number | null {
  if (!hasPeriodBudget(budget)) return null;
  return (variance / budget) * 100;
}

function pct(budget: number, variance: number): number | null {
  return variancePctOf(budget, variance);
}

function amounts(
  annual: number,
  budget: number,
  actual: number,
  projected: number,
): PnlAmounts {
  const varianceUsd = budget - projected - actual;
  return {
    annualBudgetUsd: annual,
    periodBudgetUsd: budget,
    actualUsd: actual,
    projectedUsd: projected,
    varianceUsd,
    variancePct: pct(budget, varianceUsd),
  };
}

export function sumAnnualBudget(rows: readonly BudgetCostRow[]): number {
  const seen = new Map<string, number>();
  for (const r of rows) {
    seen.set(`${r.costCenter}|${r.ledgerCategory ?? r.category}|${r.fiscalPeriod}`, r.annualBudgetUsd);
  }
  let total = 0;
  for (const v of seen.values()) total += v;
  return total;
}

function actualMonthKey(r: FixedCostRow): string {
  return (r.invoiceDate || "").slice(0, 7);
}

export function buildFixedCostsPnl(
  budgetRows: readonly BudgetCostRow[],
  actualRows: readonly FixedCostRow[],
  monthKeys: readonly string[],
  emptyCenters?: readonly string[],
  plannedRows?: readonly PlannedCostRow[],
  fillCategories?: readonly string[],
): PnlSummary {
  const months = new Set(monthKeys);

  interface Bucket {
    costCenter: string;
    category: string;
    budget: number;
    actual: number;
    projected: number;
    rows: FixedCostRow[];
    annualRows: BudgetCostRow[];
    planRows: PlannedCostRow[];
  }
  const buckets = new Map<string, Bucket>();
  const bucket = (costCenter: string, category: string): Bucket => {
    const key = `${costCenter}|${category}`;
    let b = buckets.get(key);
    if (!b) {
  b = { costCenter, category, budget: 0, actual: 0, projected: 0, rows: [], annualRows: [], planRows: [] };
      buckets.set(key, b);
    }
    return b;
  };

  const centerKey = (raw: string) => costCenterLabel(normKey(raw));

  let budgetLines = 0;
  for (const r of budgetRows) {
    if (months.size > 0 && !months.has(r.monthKey)) continue;
    budgetLines++;
    const b = bucket(centerKey(r.costCenter), r.category);
    b.budget += r.monthlyBudgetUsd;
    b.annualRows.push(r);
  }

  for (const r of plannedRows ?? []) {
    if (months.size > 0 && !months.has(r.monthKey)) continue;
    const b = bucket(centerKey(r.costCenter), normKey(r.category));
    b.projected += r.monthlyBudgetUsd;
    b.planRows.push(r);
  }

  for (const r of actualRows) {
    const mk = actualMonthKey(r);
    if (months.size > 0 && mk && !months.has(mk)) continue;
    const costCenter = centerKey(r.costCenter);
    const category = normKey(r.category);
    const b = bucket(costCenter, category);
    b.actual += r.amountUsd;
    b.rows.push(r);
  }

  const live = new Set(emptyCenters ?? []);
  const keep = new Set(fillCategories ?? []);
  if (keep.size > 0) {
    for (const b of buckets.values()) {
      if (b.budget !== 0 || b.actual !== 0 || b.projected !== 0 || b.rows.length > 0) live.add(b.costCenter);
    }
    for (const c of live) for (const cat of keep) bucket(c, cat);
  }

  const centerMap = new Map<string, PnlCategoryNode[]>();
  const centerAnnualRows = new Map<string, BudgetCostRow[]>();
  for (const b of buckets.values()) {
    if (b.budget === 0 && b.actual === 0 && b.projected === 0 && b.rows.length === 0 && !(keep.has(b.category) && live.has(b.costCenter))) continue;
    const annual = sumAnnualBudget(b.annualRows);
    const node: PnlCategoryNode = {
      key: `${b.costCenter}|${b.category}`,
      category: b.category,
      rows: b.rows.slice().sort((x, y) => y.invoiceDate.localeCompare(x.invoiceDate)),
      planRows: b.planRows.slice().sort((x, y) => (x.dateIso || "").localeCompare(y.dateIso || "")),
      ...amounts(annual, b.budget, b.actual, b.projected),
    };
    const list = centerMap.get(b.costCenter);
    if (list) list.push(node);
    else centerMap.set(b.costCenter, [node]);
    const ar = centerAnnualRows.get(b.costCenter);
    if (ar) ar.push(...b.annualRows);
    else centerAnnualRows.set(b.costCenter, [...b.annualRows]);
  }

  const centers: PnlCenterNode[] = [];
  for (const [costCenter, categories] of centerMap) {
    let budget = 0;
    let actual = 0;
    let projected = 0;
    let txCount = 0;
    for (const c of categories) {
      budget += c.periodBudgetUsd;
      actual += c.actualUsd;
      projected += c.projectedUsd;
      txCount += c.rows.length;
    }
    const annual = sumAnnualBudget(centerAnnualRows.get(costCenter) ?? []);
    categories.sort(
      (a, b) =>
        b.periodBudgetUsd - a.periodBudgetUsd ||
        b.actualUsd - a.actualUsd ||
        a.category.localeCompare(b.category, "tr"),
    );
    centers.push({
      key: costCenter,
      costCenter,
      categories,
      transactionCount: txCount,
      hasBudget: hasPeriodBudget(budget),
      hasActual: actual !== 0 || txCount > 0,
      ...amounts(annual, budget, actual, projected),
    });
  }

  if (emptyCenters?.length) {
    const seen = new Set(centers.map((c) => c.costCenter));
    for (const name of emptyCenters) {
      if (seen.has(name)) continue;
      seen.add(name);
      centers.push({
        key: name,
        costCenter: name,
        categories: [],
        transactionCount: 0,
        hasBudget: false,
        hasActual: false,
        ...amounts(0, 0, 0, 0),
      });
    }
  }

  centers.sort(
    (a, b) =>
      b.periodBudgetUsd - a.periodBudgetUsd ||
      b.actualUsd - a.actualUsd ||
      a.costCenter.localeCompare(b.costCenter, "tr"),
  );

  let tBudget = 0;
  let tActual = 0;
  let tx = 0;
  let overspendCount = 0;
  let topOverspend = "";
  let worst = 0;
  for (const c of centers) {
    tBudget += c.periodBudgetUsd;
    tActual += c.actualUsd;
    tx += c.transactionCount;
    if (isOverspent(c)) {
      overspendCount++;
      if (c.varianceUsd < worst) {
        worst = c.varianceUsd;
        topOverspend = c.costCenter;
      }
    }
  }
  const tAnnual = sumAnnualBudget(budgetRows);
  const tProjected = centers.reduce((n, c) => n + c.projectedUsd, 0);

  return {
    centers,
    totals: amounts(tAnnual, tBudget, tActual, tProjected),
    overspendCount,
    topOverspend,
    transactionCount: tx,
    budgetMissing: budgetLines === 0 && tx > 0,
  };
}

export function monthKeysBetween(from: string, to: string): string[] {
  const a = new Date(`${from}T00:00:00`);
  const b = new Date(`${to}T00:00:00`);
  const out: string[] = [];
  let cur = new Date(a.getFullYear(), a.getMonth(), 1);
  const end = new Date(b.getFullYear(), b.getMonth(), 1);
  while (cur <= end) {
    out.push(`${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, "0")}`);
    cur = new Date(cur.getFullYear(), cur.getMonth() + 1, 1);
  }
  return out;
}
