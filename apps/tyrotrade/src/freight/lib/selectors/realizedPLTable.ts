import type { Project } from "@/freight/lib/dataverse/entities";
import { selectExecutionDate, selectFxDate, selectTotalTons } from "./project";
import { selectProjectPL } from "./profitLoss";
import { toUsdAtDate } from "@/freight/lib/finance/fxRates";
import {
  getFinancialYear,
  type FinancialYear,
} from "@/freight/lib/dashboard/financialPeriod";
import {
  BUDGET_EXCLUDED_SEGMENTS,
  budgetForMonth,
} from "@/freight/lib/dataverse/segmentBudget";
import type { RealizedByMonthMap } from "@/freight/lib/dataverse/realizedByMonth";
import { fyMonthLabel } from "@/freight/lib/monthLabel";


const KNOWN = new Set(["USD", "EUR", "TRY", "RUB", "GBP"]);

export interface ProjectMetrics {
  projQtyTons: number;
  projRevenueUsd: number;
  projPLUsd: number;
  realQtyTons: number;
  realRevenueUsd: number;
  realPLUsd: number;
}

export function computeProjectMetrics(
  p: Project,
  realizedExpenseByProject: Map<string, number>
): ProjectMetrics {
  const pl = selectProjectPL(p);
  const cur = (pl.currency ?? "USD").toUpperCase();
  const fxDate = selectFxDate(p);
  const toUsd = (v: number) => (KNOWN.has(cur) ? toUsdAtDate(v, cur, fxDate) : v);

  const projRevenueUsd = toUsd(pl.salesTotal);
  const estPurchaseUsd = toUsd(pl.purchaseTotal);
  const projPLUsd =
    pl.salesTotal > 0 || pl.purchaseTotal > 0
      ? projRevenueUsd - estPurchaseUsd - pl.expenseTotal
      : 0;

  const rawRealRevenue = p.salesActualUsd ?? 0;
  const rawRealPurchase = p.purchaseActualUsd ?? 0;
  const hasBothRealizedSides = rawRealRevenue > 0 && rawRealPurchase > 0;
  const realExpenseUsd = hasBothRealizedSides
    ? realizedExpenseByProject.get(p.projectNo) ?? 0
    : 0;
  const realRevenueUsd = hasBothRealizedSides ? rawRealRevenue : 0;
  const realPLUsd = hasBothRealizedSides
    ? rawRealRevenue - rawRealPurchase - realExpenseUsd
    : 0;

  return {
    projQtyTons: selectTotalTons(p),
    projRevenueUsd,
    projPLUsd,
    realQtyTons: hasBothRealizedSides ? p.salesActualQtyTons ?? 0 : 0,
    realRevenueUsd,
    realPLUsd,
  };
}

export interface RealizedPLMonthRow {
  monthKey: string;
  monthLabel: string;
  projQtyTons: number;
  projRevenueUsd: number;
  projPLUsd: number;
  budgetUsd: number;
  realQtyTons: number;
  realRevenueUsd: number;
  realPLUsd: number;
  plToBudgetPct: number | null;
  isFuture: boolean;
  projectCount: number;
}

export interface RealizedPLTableData {
  rows: RealizedPLMonthRow[];
  total: RealizedPLMonthRow;
}

function monthKeyOf(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function budgetScopeSegments(
  budgetMap: Map<string, Map<string, number>>,
  scopeSegments?: Set<string>
): Set<string> {
  if (scopeSegments && scopeSegments.size > 0) return scopeSegments;
  return new Set([...budgetMap.keys()].filter((s) => !BUDGET_EXCLUDED_SEGMENTS.has(s)));
}

export function buildRealizedPLTable(
  projects: Project[],
  realizedExpenseByProject: Map<string, number>,
  budgetMap: Map<string, Map<string, number>>,
  now: Date = new Date(),
  fy: FinancialYear = getFinancialYear(now),
  totalLabel = "Toplam",
  scopeSegments?: Set<string>,
  realizedByMonth?: RealizedByMonthMap
): RealizedPLTableData {
  const nowKey = monthKeyOf(now);
  const segments = budgetScopeSegments(budgetMap, scopeSegments);

  const rows: RealizedPLMonthRow[] = [];
  const indexByKey = new Map<string, number>();
  for (let i = 0; i < 12; i++) {
    const d = new Date(fy.startYear, 6 + i, 1);
    const monthKey = monthKeyOf(d);
    indexByKey.set(monthKey, i);
    rows.push({
      monthKey,
      monthLabel: fyMonthLabel(d),
      projQtyTons: 0,
      projRevenueUsd: 0,
      projPLUsd: 0,
      budgetUsd: budgetForMonth(budgetMap, segments, monthKey),
      realQtyTons: 0,
      realRevenueUsd: 0,
      realPLUsd: 0,
      plToBudgetPct: null,
      isFuture: monthKey > nowKey,
      projectCount: 0,
    });
  }

  const useMonthly = !!realizedByMonth && realizedByMonth.size > 0;
  const rowProjects: Set<string>[] = rows.map(() => new Set<string>());

  for (const p of projects) {
    const exec = new Date(selectExecutionDate(p));
    const execIdx = Number.isNaN(exec.getTime())
      ? undefined
      : indexByKey.get(monthKeyOf(exec));
    const m = computeProjectMetrics(p, realizedExpenseByProject);

    if (execIdx !== undefined) {
      const row = rows[execIdx];
      row.projQtyTons += m.projQtyTons;
      row.projRevenueUsd += m.projRevenueUsd;
      row.projPLUsd += m.projPLUsd;
      rowProjects[execIdx].add(p.projectNo);
    }

    const hasBothRealizedSides =
      (p.salesActualUsd ?? 0) > 0 && (p.purchaseActualUsd ?? 0) > 0;
    if (useMonthly && hasBothRealizedSides) {
      const byMonth = realizedByMonth!.get(p.projectNo);
      const expenseTotal = realizedExpenseByProject.get(p.projectNo) ?? 0;
      const totalRev = byMonth
        ? [...byMonth.values()].reduce((s, e) => s + e.revenueUsd, 0)
        : 0;
      if (byMonth && byMonth.size > 0 && totalRev > 0) {
        for (const [mk, e] of byMonth) {
          const idx = indexByKey.get(mk);
          if (idx === undefined) continue;
          const row = rows[idx];
          const expAlloc = expenseTotal * (e.revenueUsd / totalRev);
          row.realQtyTons += e.qtyTons;
          row.realRevenueUsd += e.revenueUsd;
          row.realPLUsd += e.revenueUsd - e.purchaseUsd - expAlloc;
          rowProjects[idx].add(p.projectNo);
        }
      }
    } else if (execIdx !== undefined) {
      const row = rows[execIdx];
      row.realQtyTons += m.realQtyTons;
      row.realRevenueUsd += m.realRevenueUsd;
      row.realPLUsd += m.realPLUsd;
    }
  }

  for (let i = 0; i < rows.length; i++) {
    rows[i].projectCount = rowProjects[i].size;
  }

  for (const row of rows) {
    row.plToBudgetPct =
      row.budgetUsd !== 0 ? (row.realPLUsd / row.budgetUsd) * 100 : null;
  }

  const total: RealizedPLMonthRow = {
    monthKey: "TOTAL",
    monthLabel: totalLabel,
    projQtyTons: sum(rows, "projQtyTons"),
    projRevenueUsd: sum(rows, "projRevenueUsd"),
    projPLUsd: sum(rows, "projPLUsd"),
    budgetUsd: sum(rows, "budgetUsd"),
    realQtyTons: sum(rows, "realQtyTons"),
    realRevenueUsd: sum(rows, "realRevenueUsd"),
    realPLUsd: sum(rows, "realPLUsd"),
    plToBudgetPct: null,
    isFuture: false,
    projectCount: sum(rows, "projectCount"),
  };
  total.plToBudgetPct =
    total.budgetUsd !== 0 ? (total.realPLUsd / total.budgetUsd) * 100 : null;

  return { rows, total };
}

function sum(rows: RealizedPLMonthRow[], key: keyof RealizedPLMonthRow): number {
  let s = 0;
  for (const r of rows) s += Number(r[key]) || 0;
  return s;
}


export interface RealizedPLProjectRow {
  projectNo: string;
  projectName: string;
  vesselName?: string;
  segment?: string;
  qtyTons: number;
  revenueUsd: number;
  plUsd: number;
  budgetUsd: number;
}

export interface RealizedPLMonthDetail {
  monthKey: string;
  monthLabel: string;
  monthBudgetUsd: number;
  projected: RealizedPLProjectRow[];
  realized: RealizedPLProjectRow[];
}

export function buildMonthDetail(
  projects: Project[],
  monthKey: string,
  monthLabel: string,
  realizedExpenseByProject: Map<string, number>,
  budgetMap: Map<string, Map<string, number>>,
  scopeSegments?: Set<string>,
  realizedByMonth?: RealizedByMonthMap
): RealizedPLMonthDetail {
  const inMonth = projects.filter((p) => {
    const exec = new Date(selectExecutionDate(p));
    return !Number.isNaN(exec.getTime()) && monthKeyOf(exec) === monthKey;
  });

  const monthBudgetUsd = budgetForMonth(
    budgetMap,
    budgetScopeSegments(budgetMap, scopeSegments),
    monthKey
  );

  const useMonthly = !!realizedByMonth && realizedByMonth.size > 0;
  const byNo = new Map(projects.map((p) => [p.projectNo, p]));
  const baseOf = (p: Project) => ({
    projectNo: p.projectNo,
    projectName: p.projectName,
    vesselName: p.vesselPlan?.vesselName,
    segment: p.segment ?? undefined,
  });

  const projected: RealizedPLProjectRow[] = [];
  for (const p of inMonth) {
    const m = computeProjectMetrics(p, realizedExpenseByProject);
    projected.push({
      ...baseOf(p),
      qtyTons: m.projQtyTons,
      revenueUsd: m.projRevenueUsd,
      plUsd: m.projPLUsd,
      budgetUsd: monthBudgetUsd,
    });
  }

  const realized: RealizedPLProjectRow[] = [];
  if (useMonthly) {
    for (const [projectNo, byMonth] of realizedByMonth!) {
      const e = byMonth.get(monthKey);
      if (!e) continue;
      const p = byNo.get(projectNo);
      if (!p) continue;
      if (!((p.salesActualUsd ?? 0) > 0 && (p.purchaseActualUsd ?? 0) > 0))
        continue;
      const totalRev = [...byMonth.values()].reduce(
        (s, x) => s + x.revenueUsd,
        0
      );
      const expenseTotal = realizedExpenseByProject.get(projectNo) ?? 0;
      const expAlloc =
        totalRev > 0 ? expenseTotal * (e.revenueUsd / totalRev) : 0;
      const plUsd = e.revenueUsd - e.purchaseUsd - expAlloc;
      realized.push({
        ...baseOf(p),
        qtyTons: e.qtyTons,
        revenueUsd: e.revenueUsd,
        plUsd,
        budgetUsd: plUsd,
      });
    }
    realized.sort((a, b) => b.plUsd - a.plUsd);
  } else {
    for (const p of inMonth) {
      const m = computeProjectMetrics(p, realizedExpenseByProject);
      realized.push({
        ...baseOf(p),
        qtyTons: m.realQtyTons,
        revenueUsd: m.realRevenueUsd,
        plUsd: m.realPLUsd,
        budgetUsd: m.realPLUsd,
      });
    }
  }

  projected.sort((a, b) => b.plUsd - a.plUsd);
  if (!useMonthly) {
    const order = new Map(projected.map((r, i) => [r.projectNo, i]));
    realized.sort(
      (a, b) => (order.get(a.projectNo) ?? 0) - (order.get(b.projectNo) ?? 0)
    );
  }

  return { monthKey, monthLabel, monthBudgetUsd, projected, realized };
}

export interface RealizedPLSegmentRow {
  segment: string;
  projQtyTons: number;
  projRevenueUsd: number;
  projPLUsd: number;
  realQtyTons: number;
  realRevenueUsd: number;
  realPLUsd: number;
  projectCount: number;
}

export function groupMonthDetailBySegment(
  detail: RealizedPLMonthDetail
): RealizedPLSegmentRow[] {
  const acc = new Map<string, RealizedPLSegmentRow & { nos: Set<string> }>();
  const slot = (seg: string) => {
    let row = acc.get(seg);
    if (!row) {
      row = {
        segment: seg,
        projQtyTons: 0,
        projRevenueUsd: 0,
        projPLUsd: 0,
        realQtyTons: 0,
        realRevenueUsd: 0,
        realPLUsd: 0,
        projectCount: 0,
        nos: new Set<string>(),
      };
      acc.set(seg, row);
    }
    return row;
  };

  for (const r of detail.projected) {
    const row = slot((r.segment ?? "").trim());
    row.projQtyTons += r.qtyTons;
    row.projRevenueUsd += r.revenueUsd;
    row.projPLUsd += r.plUsd;
    row.nos.add(r.projectNo);
  }
  for (const r of detail.realized) {
    const row = slot((r.segment ?? "").trim());
    row.realQtyTons += r.qtyTons;
    row.realRevenueUsd += r.revenueUsd;
    row.realPLUsd += r.plUsd;
    row.nos.add(r.projectNo);
  }

  return [...acc.values()]
    .map(({ nos, ...row }) => ({ ...row, projectCount: nos.size }))
    .sort(
      (a, b) =>
        b.realPLUsd - a.realPLUsd ||
        b.projPLUsd - a.projPLUsd ||
        a.segment.localeCompare(b.segment)
    );
}
