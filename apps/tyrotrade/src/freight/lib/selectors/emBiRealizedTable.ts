import type { RealizedPLMonthDetail, RealizedPLMonthRow, RealizedPLProjectRow, RealizedPLTableData } from "./realizedPLTable";
import { fyMonthLabelFromKey } from "@/freight/lib/monthLabel";

export interface EmBiMonth {
  monthKey: string;
  projQtyTons: number;
  projRevenueUsd: number;
  projPLUsd: number;
  budgetUsd: number;
  realQtyTons: number;
  realRevenueUsd: number;
  realPLUsd: number;
}

export interface EmBiSegmentMonth extends EmBiMonth {
  segment: string | null;
}

export interface EmBiRealized {
  fy: number;
  months: EmBiMonth[];
  segments?: EmBiSegmentMonth[];
  etlDate: string | null;
  fetchedAt: string;
}

const pct = (pl: number, budget: number) => (budget !== 0 ? (pl / budget) * 100 : null);
const n = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : 0);
const MONTH_KEYS = ["projQtyTons", "projRevenueUsd", "projPLUsd", "budgetUsd", "realQtyTons", "realRevenueUsd", "realPLUsd"] as const;

export function emBiSegments(data: EmBiRealized | null): string[] {
  const names = new Set<string>();
  for (const r of data?.segments ?? []) if (r.segment) names.add(r.segment);
  return [...names].sort((a, b) => a.localeCompare(b, "tr"));
}

function monthsFor(data: EmBiRealized, selected?: ReadonlySet<string>): EmBiMonth[] {
  if (!selected || selected.size === 0 || !data.segments) return data.months;
  const byMonth = new Map<string, EmBiMonth>(
    data.months.map((m) => [m.monthKey, { ...m, ...Object.fromEntries(MONTH_KEYS.map((k) => [k, 0])) }]),
  );
  for (const r of data.segments) {
    if (!r.segment || !selected.has(r.segment)) continue;
    const acc = byMonth.get(r.monthKey);
    if (acc) for (const k of MONTH_KEYS) acc[k] += n(r[k]);
  }
  return [...byMonth.values()];
}

export function buildEmBiTable(
  data: EmBiRealized,
  totalLabel: string,
  now: Date = new Date(),
  selected?: ReadonlySet<string>,
): RealizedPLTableData {
  const nowKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const rows: RealizedPLMonthRow[] = monthsFor(data, selected).map((m) => {
    const row = {
      monthKey: m.monthKey,
      monthLabel: fyMonthLabelFromKey(m.monthKey),
      projQtyTons: n(m.projQtyTons),
      projRevenueUsd: n(m.projRevenueUsd),
      projPLUsd: n(m.projPLUsd),
      budgetUsd: n(m.budgetUsd),
      realQtyTons: n(m.realQtyTons),
      realRevenueUsd: n(m.realRevenueUsd),
      realPLUsd: n(m.realPLUsd),
      isFuture: m.monthKey > nowKey,
      projectCount: 0,
    };
    return { ...row, plToBudgetPct: pct(row.realPLUsd, row.budgetUsd) };
  });
  const sum = (k: keyof EmBiMonth) => rows.reduce((s, r) => s + n(r[k as keyof RealizedPLMonthRow]), 0);
  const total: RealizedPLMonthRow = {
    monthKey: "TOTAL",
    monthLabel: totalLabel,
    projQtyTons: sum("projQtyTons"),
    projRevenueUsd: sum("projRevenueUsd"),
    projPLUsd: sum("projPLUsd"),
    budgetUsd: sum("budgetUsd"),
    realQtyTons: sum("realQtyTons"),
    realRevenueUsd: sum("realRevenueUsd"),
    realPLUsd: sum("realPLUsd"),
    plToBudgetPct: null,
    isFuture: false,
    projectCount: 0,
  };
  total.plToBudgetPct = pct(total.realPLUsd, total.budgetUsd);
  return { rows, total };
}

export interface EmBiProject {
  projectNo: string;
  projectName: string;
  segment: string | null;
  vesselName: string | null;
  projQtyTons: number;
  projRevenueUsd: number;
  projPLUsd: number;
  realQtyTons: number;
  realRevenueUsd: number;
  realPLUsd: number;
}

export interface EmBiMonthDetailData {
  monthKey: string;
  projects: EmBiProject[];
  fetchedAt: string;
}

export function buildEmBiMonthDetail(
  data: EmBiMonthDetailData,
  monthLabel: string,
  monthBudgetUsd: number,
  selected?: ReadonlySet<string>,
): RealizedPLMonthDetail {
  const base = (p: EmBiProject) => ({
    projectNo: p.projectNo,
    projectName: p.projectName,
    vesselName: p.vesselName ?? undefined,
    segment: p.segment ?? undefined,
  });
  const projected: RealizedPLProjectRow[] = [];
  const realized: RealizedPLProjectRow[] = [];
  for (const p of data.projects) {
    if (selected && selected.size > 0 && !(p.segment && selected.has(p.segment))) continue;
    if (n(p.projQtyTons) || n(p.projRevenueUsd) || n(p.projPLUsd)) {
      projected.push({ ...base(p), qtyTons: n(p.projQtyTons), revenueUsd: n(p.projRevenueUsd), plUsd: n(p.projPLUsd), budgetUsd: monthBudgetUsd });
    }
    if (n(p.realQtyTons) || n(p.realRevenueUsd) || n(p.realPLUsd)) {
      realized.push({ ...base(p), qtyTons: n(p.realQtyTons), revenueUsd: n(p.realRevenueUsd), plUsd: n(p.realPLUsd), budgetUsd: n(p.realPLUsd) });
    }
  }
  projected.sort((a, b) => b.plUsd - a.plUsd);
  realized.sort((a, b) => b.plUsd - a.plUsd);
  return { monthKey: data.monthKey, monthLabel, monthBudgetUsd, projected, realized };
}
