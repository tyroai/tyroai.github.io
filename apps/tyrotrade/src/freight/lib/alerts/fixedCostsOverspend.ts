import { fetchBudgetCosts, budgetMonthWindow } from "@/freight/lib/dataverse/budgetCosts";
import { fetchPlannedCosts } from "@/freight/lib/dataverse/plannedCosts";
import { fetchFixedCosts } from "@/freight/lib/dataverse/v2/fixedCostLines";
import {
  buildFixedCostsPnl,
  monthKeysBetween,
  isOverspent,
  hasPeriodBudget,
  type PnlSummary,
} from "@/freight/lib/selectors/fixedCostsPnl";
import { dataverseErrorKind } from "@/freight/lib/dataverseErrorKind";
import { scopeRowsByCostCenter, type AccessProfile } from "@/access";
import { ALERTS } from "@/lib/alertsPolicy";
import { severityTier, fingerprint } from "@/lib/alertsStore";
import { alertSection, fixedCostsBasePath } from "@/lib/fixedCostsLink";
import { rowsOfSection, type Section } from "@/freight/lib/dataverse/costCenters";


export interface AlertItem {
  ruleId: string;
  fingerprint: string;
  subject: string;
  period: string;
  severity: 1 | 2 | 3 | 4;
  hasBudget: boolean;
  budgetUsd: number;
  plannedUsd: number;
  actualUsd: number;
  overrunUsd: number;
  overrunPct: number | null;
  to: string;
  section?: Section;
}

export interface AlertsResult {
  status: "ok" | "error";
  period: string;
  items: AlertItem[];
  budgetMissing?: boolean;
  timings?: {
    budgetMs: number;
    plannedMs: number;
    actualMs: number;
    fetchMs: number;
    buildMs: number;
    totalMs: number;
    scannedVouchers: number;
    rows: { budget: number; planned: number; actual: number };
  };
  errorKind?: "permission" | "generic";
  errorMessage?: string;
}

export const RULE_ID = "fixed-costs.overspend";

export function alertMonthRange(now: Date): { from: string; to: string } {
  const closing = now.getDate() <= ALERTS.closingWindowDays;
  const y = now.getFullYear();
  const m = now.getMonth() - (closing ? 1 : 0);
  const start = new Date(y, m, 1);
  const end = new Date(y, m + 1, 0);
  const iso = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  return { from: iso(start), to: iso(end) };
}

function tierOf(overrunUsd: number, budgetUsd: number): 1 | 2 | 3 | 4 {
  const r = budgetUsd > 0 ? overrunUsd / budgetUsd : Number.POSITIVE_INFINITY;
  if (r <= 0.1) return 1;
  if (r <= 0.25) return 2;
  if (r <= 0.5) return 3;
  return 4;
}

export function itemsFromPnl(pnl: PnlSummary, period: string, section: Section = "trade"): AlertItem[] {
  if (pnl.budgetMissing) return [];

  const items: AlertItem[] = [];
  for (const c of pnl.centers) {
    if (!isOverspent(c)) continue;
    const overrun = -c.varianceUsd;
    if (overrun < ALERTS.minAbsUsd) continue;
    const hasBudget = c.periodBudgetUsd > 0 && hasPeriodBudget(c.periodBudgetUsd);
    const severity = hasBudget
      ? tierOf(overrun, c.periodBudgetUsd)
      : ((severityTier(overrun) + 1) as 1 | 2 | 3 | 4);
    const key = section === "energy" && alertSection(c.costCenter) !== "energy" ? `energy:${c.costCenter}` : c.costCenter;
    items.push({
      ruleId: RULE_ID,
      subject: c.costCenter,
      period,
      severity,
      hasBudget,
      budgetUsd: c.periodBudgetUsd,
      plannedUsd: c.projectedUsd,
      actualUsd: c.actualUsd,
      overrunUsd: overrun,
      overrunPct: hasBudget ? (overrun / c.periodBudgetUsd) * 100 : null,
      to: fixedCostsBasePath(section),
      section,
      fingerprint: fingerprint(RULE_ID, key, period, severityTier(overrun)),
    });
  }
  items.sort((a, b) => b.overrunUsd - a.overrunUsd);
  return items;
}

export async function evaluateOverspend(
  access: AccessProfile,
  now: Date,
): Promise<AlertsResult> {
  const range = alertMonthRange(now);
  const win = budgetMonthWindow(range.from, range.to);
  const period = win.from.slice(0, 7);

  const t0 = performance.now();
  const ms = { budget: 0, planned: 0, actual: 0 };
  const timed = <T,>(k: keyof typeof ms, p: Promise<T>): Promise<T> =>
    p.then((v) => {
      ms[k] = Math.round(performance.now() - t0);
      return v;
    });

  let budget, planned, actual;
  try {
    [budget, planned, actual] = await Promise.all([
      timed("budget", fetchBudgetCosts(win.from, win.to)),
      timed("planned", fetchPlannedCosts(win.from, win.to)),
      timed("actual", fetchFixedCosts(win.from, win.to, undefined, "invoice", { skipParties: true })),
    ]);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return {
      status: "error",
      period,
      items: [],
      errorKind: dataverseErrorKind(message) === "permission" ? "permission" : "generic",
      errorMessage: message,
    };
  }

  const fetchMs = Math.round(performance.now() - t0);
  const budgetRows = scopeRowsByCostCenter(budget.rows, access);
  const plannedRows = scopeRowsByCostCenter(planned.rows, access);
  const actualRows = scopeRowsByCostCenter(actual.rows, access);

  const months = monthKeysBetween(win.from, win.to);
  const pnlOf = (section: Section) =>
    buildFixedCostsPnl(
      rowsOfSection(budgetRows, section),
      rowsOfSection(actualRows, section),
      months,
      undefined,
      rowsOfSection(plannedRows, section),
    );
  const pnl = pnlOf("trade");
  const items = [...itemsFromPnl(pnl, period, "trade"), ...itemsFromPnl(pnlOf("energy"), period, "energy")].sort(
    (a, b) => b.overrunUsd - a.overrunUsd,
  );
  const totalMs = Math.round(performance.now() - t0);
  return {
    status: "ok",
    period,
    items,
    budgetMissing: pnl.budgetMissing,
    timings: {
      budgetMs: ms.budget,
      plannedMs: ms.planned,
      actualMs: ms.actual,
      fetchMs,
      buildMs: totalMs - fetchMs,
      totalMs,
      scannedVouchers: actual.scannedVouchers,
      rows: { budget: budgetRows.length, planned: plannedRows.length, actual: actualRows.length },
    },
  };
}
