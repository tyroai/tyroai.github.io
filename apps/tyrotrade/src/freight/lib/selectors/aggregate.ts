import type { Project } from "@/freight/lib/dataverse/entities";
import {
  selectActualBooked,
  selectCargoValueUsd,
  selectEstimateTotal,
  selectFxDate,
  selectStage,
  selectTotalKg,
  selectTransitDays,
  type RouteStage,
} from "./project";
import { selectProjectPL } from "./profitLoss";
import { toUsdAtDate } from "@/freight/lib/finance/fxRates";



export type StageCounts = Record<RouteStage, number> & {
  unscheduled: number;
};

export function aggregateByStage(
  projects: Project[],
  now: Date = new Date()
): StageCounts {
  const counts: StageCounts = {
    "pre-loading": 0,
    "at-loading-port": 0,
    loading: 0,
    "in-transit": 0,
    "at-discharge-port": 0,
    discharged: 0,
    unscheduled: 0,
  };
  for (const p of projects) {
    const stage = selectStage(p, now);
    if (stage === null) counts.unscheduled++;
    else counts[stage]++;
  }
  return counts;
}

export function aggregatePipelineBuckets(
  projects: Project[],
  now: Date = new Date()
): { loading: number; inTransit: number; atDischarge: number } {
  const c = aggregateByStage(projects, now);
  return {
    loading: c.loading + c["at-loading-port"],
    inTransit: c["in-transit"],
    atDischarge: c["at-discharge-port"],
  };
}


const IN_TRANSIT_STAGES = new Set<RouteStage>([
  "loading",
  "at-loading-port",
  "in-transit",
  "at-discharge-port",
]);

export function aggregateInTransitKg(
  projects: Project[],
  now: Date = new Date()
): { kg: number; projectCount: number } {
  let kg = 0;
  let projectCount = 0;
  for (const p of projects) {
    const stage = selectStage(p, now);
    if (stage && IN_TRANSIT_STAGES.has(stage)) {
      kg += selectTotalKg(p);
      projectCount++;
    }
  }
  return { kg, projectCount };
}


export function aggregateCargoValueUsd(projects: Project[]): number {
  return projects.reduce((sum, p) => sum + selectCargoValueUsd(p), 0);
}


export interface BudgetAggregate {
  estimate: number;
  actual: number;
  variance: number;
  variancePct: number;
  contributingCount: number;
}

export function aggregateBudget(projects: Project[]): BudgetAggregate {
  let estimate = 0;
  let actual = 0;
  let contributingCount = 0;
  for (const p of projects) {
    if (p.costEstimate || p.actualCost) {
      estimate += selectEstimateTotal(p);
      actual += selectActualBooked(p);
      contributingCount++;
    }
  }
  const variance = estimate - actual;
  const variancePct = estimate > 0 ? (variance / estimate) * 100 : 0;
  return { estimate, actual, variance, variancePct, contributingCount };
}


export function topByCargoValue<T extends Project>(
  projects: T[],
  n: number
): Array<T & { cargoValueUsd: number }> {
  return projects
    .map((p) => ({ ...p, cargoValueUsd: selectCargoValueUsd(p) }))
    .sort((a, b) => b.cargoValueUsd - a.cargoValueUsd)
    .slice(0, n);
}


export interface CorridorRow {
  loadingPort: string;
  dischargePort: string;
  count: number;
  totalCargoValueUsd: number;
}

export function aggregateByCorridor(projects: Project[]): CorridorRow[] {
  const map = new Map<string, CorridorRow>();
  for (const p of projects) {
    const lp = p.vesselPlan?.loadingPort.name;
    const dp = p.vesselPlan?.dischargePort.name;
    if (!lp || !dp) continue;
    const key = `${lp}__${dp}`;
    const existing = map.get(key);
    if (existing) {
      existing.count++;
      existing.totalCargoValueUsd += selectCargoValueUsd(p);
    } else {
      map.set(key, {
        loadingPort: lp,
        dischargePort: dp,
        count: 1,
        totalCargoValueUsd: selectCargoValueUsd(p),
      });
    }
  }
  return [...map.values()].sort((a, b) => b.count - a.count);
}


export interface EstimatedPLAggregate {
  salesTotalUsd: number;
  purchaseTotalUsd: number;
  expenseTotalUsd: number;
  pl: number;
  marginPct: number;
  contributingCount: number;
  fxConvertedCount: number;
  unknownCurrencyCount: number;
}

export function aggregateEstimatedPL(projects: Project[]): EstimatedPLAggregate {
  let salesTotalUsd = 0;
  let purchaseTotalUsd = 0;
  let expenseTotalUsd = 0;
  let contributingCount = 0;
  let fxConvertedCount = 0;
  let unknownCurrencyCount = 0;
  const KNOWN = new Set(["USD", "EUR", "TRY", "RUB", "GBP"]);
  for (const p of projects) {
    const pl = selectProjectPL(p);
    if (pl.salesTotal <= 0 && pl.purchaseTotal <= 0) continue;
    const cur = (pl.currency ?? "USD").toUpperCase();
    const fxDate = selectFxDate(p);
    salesTotalUsd += toUsdAtDate(pl.salesTotal, cur, fxDate);
    purchaseTotalUsd += toUsdAtDate(pl.purchaseTotal, cur, fxDate);
    expenseTotalUsd += pl.expenseTotal;
    contributingCount++;
    if (cur !== "USD") fxConvertedCount++;
    if (!KNOWN.has(cur)) unknownCurrencyCount++;
  }
  const pl = salesTotalUsd - purchaseTotalUsd - expenseTotalUsd;
  const marginPct = salesTotalUsd > 0 ? (pl / salesTotalUsd) * 100 : 0;
  return {
    salesTotalUsd,
    purchaseTotalUsd,
    expenseTotalUsd,
    pl,
    marginPct,
    contributingCount,
    fxConvertedCount,
    unknownCurrencyCount,
  };
}


export interface MarginBuckets {
  positive: number;
  marginal: number;
  negative: number;
  unknown: number;
}

export function aggregateMarginDistribution(projects: Project[]): MarginBuckets {
  const out: MarginBuckets = {
    positive: 0,
    marginal: 0,
    negative: 0,
    unknown: 0,
  };
  for (const p of projects) {
    const pl = selectProjectPL(p);
    if (pl.marginPct == null) {
      out.unknown++;
      continue;
    }
    if (pl.marginPct > 5) out.positive++;
    else if (pl.marginPct >= -5) out.marginal++;
    else out.negative++;
  }
  return out;
}


export type CurrencyCode = "USD" | "EUR" | "TRY" | "OTHER";

export interface CurrencyBreakdown {
  count: number;
  totalNative: number;
}

export interface CurrencyExposure {
  byCurrency: Record<CurrencyCode, CurrencyBreakdown>;
  dominant: CurrencyCode;
  hhi: number;
  totalProjects: number;
}

export function aggregateCurrencyExposure(projects: Project[]): CurrencyExposure {
  const byCurrency: Record<CurrencyCode, CurrencyBreakdown> = {
    USD: { count: 0, totalNative: 0 },
    EUR: { count: 0, totalNative: 0 },
    TRY: { count: 0, totalNative: 0 },
    OTHER: { count: 0, totalNative: 0 },
  };
  for (const p of projects) {
    const c = (p.lines[0]?.currency ?? p.currency ?? "OTHER") as string;
    const key: CurrencyCode =
      c === "USD" || c === "EUR" || c === "TRY" ? c : "OTHER";
    byCurrency[key].count++;
    let total = 0;
    for (const l of p.lines) {
      if (l.unitPrice > 0 && l.quantityKg > 0) {
        total += (l.quantityKg / 1000) * l.unitPrice;
      }
    }
    byCurrency[key].totalNative += total;
  }
  const totalProjects = projects.length;
  let hhi = 0;
  let dominant: CurrencyCode = "USD";
  let dominantCount = -1;
  for (const k of ["USD", "EUR", "TRY", "OTHER"] as CurrencyCode[]) {
    const cnt = byCurrency[k].count;
    if (totalProjects > 0) {
      const share = cnt / totalProjects;
      hhi += share * share;
    }
    if (cnt > dominantCount) {
      dominantCount = cnt;
      dominant = k;
    }
  }
  return { byCurrency, dominant, hhi, totalProjects };
}


export interface VelocityStats {
  avgDays: number;
  minDays: number;
  maxDays: number;
  sampleSize: number;
}

export function aggregateAvgTransitDays(projects: Project[]): VelocityStats {
  const days: number[] = [];
  for (const p of projects) {
    const d = selectTransitDays(p);
    if (d != null) days.push(d);
  }
  if (days.length === 0)
    return { avgDays: 0, minDays: 0, maxDays: 0, sampleSize: 0 };
  const sum = days.reduce((a, b) => a + b, 0);
  let min = days[0];
  let max = days[0];
  for (const d of days) {
    if (d < min) min = d;
    if (d > max) max = d;
  }
  return {
    avgDays: Math.round(sum / days.length),
    minDays: min,
    maxDays: max,
    sampleSize: days.length,
  };
}


export interface CounterpartyRow {
  name: string;
  role: "supplier" | "buyer";
  count: number;
  totalCargoValueUsd: number;
}

export interface CounterpartyMix {
  suppliers: CounterpartyRow[];
  buyers: CounterpartyRow[];
  supplierHHI: number;
  buyerHHI: number;
}

function buildCounterpartyTable(
  projects: Project[],
  pickName: (p: Project) => string | undefined,
  role: "supplier" | "buyer"
): { rows: CounterpartyRow[]; hhi: number } {
  const map = new Map<string, CounterpartyRow>();
  let total = 0;
  for (const p of projects) {
    const name = (pickName(p) ?? "").trim();
    if (!name) continue;
    total++;
    const existing = map.get(name);
    const cv = selectCargoValueUsd(p);
    if (existing) {
      existing.count++;
      existing.totalCargoValueUsd += cv;
    } else {
      map.set(name, { name, role, count: 1, totalCargoValueUsd: cv });
    }
  }
  let hhi = 0;
  if (total > 0) {
    for (const r of map.values()) {
      const share = r.count / total;
      hhi += share * share;
    }
  }
  return {
    rows: [...map.values()].sort((a, b) => b.count - a.count),
    hhi,
  };
}

export function aggregateCounterpartyMix(projects: Project[]): CounterpartyMix {
  const sup = buildCounterpartyTable(
    projects,
    (p) => p.vesselPlan?.supplier,
    "supplier"
  );
  const buy = buildCounterpartyTable(
    projects,
    (p) => p.vesselPlan?.buyer,
    "buyer"
  );
  return {
    suppliers: sup.rows,
    buyers: buy.rows,
    supplierHHI: sup.hhi,
    buyerHHI: buy.hhi,
  };
}


export function topBySalesActual<T extends Project>(
  projects: T[],
  n: number
): Array<T & { salesActualUsd: number }> {
  return projects
    .map((p) => ({ ...p, salesActualUsd: p.salesActualUsd ?? 0 }))
    .filter((r) => r.salesActualUsd > 0)
    .sort((a, b) => b.salesActualUsd - a.salesActualUsd)
    .slice(0, n);
}

export function topByExpense<T extends Project>(
  projects: T[],
  n: number
): Array<T & { expenseTotalUsd: number }> {
  return projects
    .map((p) => ({ ...p, expenseTotalUsd: selectEstimateTotal(p) }))
    .filter((r) => r.expenseTotalUsd > 0)
    .sort((a, b) => b.expenseTotalUsd - a.expenseTotalUsd)
    .slice(0, n);
}

export function topByMargin<T extends Project>(
  projects: T[],
  n: number,
  dir: "asc" | "desc"
): Array<T & { marginPct: number; pl: number; salesTotal: number }> {
  const enriched = projects
    .map((p) => {
      const pl = selectProjectPL(p);
      return { ...p, marginPct: pl.marginPct ?? 0, pl: pl.pl, salesTotal: pl.salesTotal };
    })
    .filter((r) => r.salesTotal > 0);
  enriched.sort((a, b) =>
    dir === "asc" ? a.marginPct - b.marginPct : b.marginPct - a.marginPct
  );
  return enriched.slice(0, n);
}


export interface SegmentRollup {
  segment: string;
  projectCount: number;
  salesActualUsd: number;
  salesEstimateUsd: number;
  purchaseEstimateUsd: number;
  expenseEstimateUsd: number;
  pl: number;
  marginPct: number | null;
}

export function aggregateBySegment(projects: Project[]): SegmentRollup[] {
  const map = new Map<string, SegmentRollup>();
  for (const p of projects) {
    const key = (p.segment ?? "").trim() || "Tanımsız";
    const pl = selectProjectPL(p);
    const cur = (pl.currency ?? "USD").toUpperCase();
    const fxDate = selectFxDate(p);
    const salesUsd = toUsdAtDate(pl.salesTotal, cur, fxDate);
    const purchaseUsd = toUsdAtDate(pl.purchaseTotal, cur, fxDate);
    const expenseUsd = pl.expenseTotal;
    const salesActualUsd = p.salesActualUsd ?? 0;
    const existing = map.get(key);
    if (existing) {
      existing.projectCount++;
      existing.salesActualUsd += salesActualUsd;
      existing.salesEstimateUsd += salesUsd;
      existing.purchaseEstimateUsd += purchaseUsd;
      existing.expenseEstimateUsd += expenseUsd;
    } else {
      map.set(key, {
        segment: key,
        projectCount: 1,
        salesActualUsd,
        salesEstimateUsd: salesUsd,
        purchaseEstimateUsd: purchaseUsd,
        expenseEstimateUsd: expenseUsd,
        pl: 0,
        marginPct: null,
      });
    }
  }
  const out: SegmentRollup[] = [];
  for (const r of map.values()) {
    r.pl = r.salesEstimateUsd - r.purchaseEstimateUsd - r.expenseEstimateUsd;
    r.marginPct = r.salesEstimateUsd > 0 ? (r.pl / r.salesEstimateUsd) * 100 : null;
    out.push(r);
  }
  return out;
}
