import type { FixedCostRow } from "@/freight/lib/dataverse/fixedCosts";
import {
  hasPeriodBudget,
  type PnlAmounts,
  type PnlCategoryNode,
  type PnlCenterNode,
  type PnlSummary,
} from "@/freight/lib/selectors/fixedCostsPnl";


export type FcStatus = "idle" | "nobudget" | "over" | "ok";

export function statusOf(a: PnlAmounts, hasActivity = false): FcStatus {
  if (!hasPeriodBudget(a.periodBudgetUsd)) {
    return a.actualUsd === 0 && a.projectedUsd === 0 && !hasActivity ? "idle" : "nobudget";
  }
  return a.varianceUsd < 0 ? "over" : "ok";
}

export interface BarParts {
  actual: number;
  projected: number;
  over: boolean;
  none: boolean;
}

const pct = (value: number, base: number) => (base > 0 ? Math.max(0, Math.min(100, (value / base) * 100)) : 0);

export function barParts(a: PnlAmounts, scale = 0): BarParts {
  const over = a.varianceUsd < 0;
  if (!hasPeriodBudget(a.periodBudgetUsd)) {
    return { actual: pct(a.actualUsd + a.projectedUsd, scale), projected: 0, over, none: true };
  }
  const actual = pct(a.actualUsd, a.periodBudgetUsd);
  return { actual, projected: Math.min(100 - actual, pct(a.projectedUsd, a.periodBudgetUsd)), over, none: false };
}

export function barScale(summary: PnlSummary): number {
  let max = summary.totals.periodBudgetUsd;
  for (const c of summary.centers) max = Math.max(max, c.periodBudgetUsd, c.actualUsd + c.projectedUsd);
  return max;
}

const DAY = 86_400_000;
const utc = (iso: string) => Date.parse(`${iso.slice(0, 10)}T00:00:00Z`);

export function windowDays(from: string, to: string): number {
  return Math.max(1, Math.round((utc(to) - utc(from)) / DAY) + 1);
}

export function elapsedPct(from: string, to: string, todayIso: string): number | null {
  const day = Math.round((utc(todayIso) - utc(from)) / DAY) + 1;
  const days = windowDays(from, to);
  return day < 1 || day > days ? null : (day / days) * 100;
}

export interface Pace {
  used: number;
  planned: number;
  elapsed: number | null;
}

export function paceOf(totals: PnlAmounts, from: string, to: string, todayIso: string): Pace {
  const bar = barParts(totals);
  return { used: bar.actual, planned: bar.projected, elapsed: elapsedPct(from, to, todayIso) };
}

export const visibleRows = (cat: PnlCategoryNode): readonly FixedCostRow[] => cat.matchedRows ?? cat.rows;

export interface AccountLine {
  key: string;
  name: string;
  actualUsd: number;
  count: number;
  rows: FixedCostRow[];
}

export function accountLines(rows: readonly FixedCostRow[]): AccountLine[] {
  const map = new Map<string, AccountLine>();
  for (const r of rows) {
    const key = r.account || r.accountName;
    const line = map.get(key);
    if (line) {
      line.actualUsd += r.amountUsd;
      line.count++;
      line.rows.push(r);
    } else {
      map.set(key, { key, name: r.accountName || r.account, actualUsd: r.amountUsd, count: 1, rows: [r] });
    }
  }
  for (const line of map.values()) line.rows.sort((a, b) => b.invoiceDate.localeCompare(a.invoiceDate));
  return [...map.values()].sort((a, b) => b.actualUsd - a.actualUsd || a.name.localeCompare(b.name, "tr"));
}

export function topCompanyShare(rows: readonly FixedCostRow[]): { name: string; amount: number; share: number } | null {
  const byCompany = new Map<string, number>();
  let total = 0;
  for (const r of rows) {
    total += r.amountUsd;
    byCompany.set(r.companyName, (byCompany.get(r.companyName) ?? 0) + r.amountUsd);
  }
  let best: { name: string; amount: number } | null = null;
  for (const [name, amount] of byCompany) if (!best || amount > best.amount) best = { name, amount };
  return best && total > 0 ? { ...best, share: best.amount / total } : null;
}

export interface FeedRow {
  row: FixedCostRow;
  category: string;
}

export function centerFeed(center: PnlCenterNode): FeedRow[] {
  const out: FeedRow[] = [];
  for (const cat of center.categories) for (const row of visibleRows(cat)) out.push({ row, category: cat.category });
  return out.sort((a, b) => b.row.invoiceDate.localeCompare(a.row.invoiceDate));
}

export interface DaySpend {
  day: number;
  iso: string;
  amount: number;
  count: number;
  cum: number;
}

export function dailySpend(center: PnlCenterNode, from: string, to: string): DaySpend[] {
  const days = windowDays(from, to);
  const start = utc(from);
  const out: DaySpend[] = Array.from({ length: days }, (_, i) => ({
    day: i + 1,
    iso: new Date(start + i * DAY).toISOString().slice(0, 10),
    amount: 0,
    count: 0,
    cum: 0,
  }));
  for (const cat of center.categories) {
    for (const r of cat.rows) {
      const day = Math.max(1, Math.min(days, Math.round((utc(r.invoiceDate) - start) / DAY) + 1));
      out[day - 1].amount += r.amountUsd;
      out[day - 1].count++;
    }
  }
  let cum = 0;
  for (const d of out) d.cum = cum += d.amount;
  return out;
}

export interface SpendSeries {
  points: { x: number; y: number }[];
  endX: number;
  todayX: number | null;
  max: number;
}

export function spendSeries(center: PnlCenterNode, from: string, to: string, todayIso: string): SpendSeries {
  const daily = dailySpend(center, from, to);
  const points = daily.filter((d) => d.count > 0).map((d) => ({ x: d.day / daily.length, y: d.cum }));
  const elapsed = elapsedPct(from, to, todayIso);
  const todayX = elapsed === null ? null : elapsed / 100;
  const cum = daily.at(-1)?.cum ?? 0;
  const max = Math.max(center.periodBudgetUsd, center.actualUsd + center.projectedUsd, cum, 1) * 1.08;
  return { points, endX: todayX ?? 1, todayX, max };
}

export interface NotePart {
  key: string;
  vars?: Record<string, string | number>;
}

export interface LedgerNote {
  title: NotePart;
  body: NotePart[];
}

export function ledgerNote(
  summary: PnlSummary,
  money: (value: number) => string,
  categoryName: (raw: string) => string,
): LedgerNote | null {
  const { totals } = summary;
  if (summary.budgetMissing || !hasPeriodBudget(totals.periodBudgetUsd)) return null;
  const title: NotePart =
    totals.varianceUsd < 0
      ? { key: "efc.note.over", vars: { amount: money(-totals.varianceUsd) } }
      : { key: "efc.note.left", vars: { amount: money(totals.varianceUsd) } };

  const body: NotePart[] = [];
  let worst: { center: PnlCenterNode; cat: PnlCategoryNode } | null = null;
  for (const center of summary.centers) {
    for (const cat of center.categories) {
      if (!hasPeriodBudget(cat.periodBudgetUsd) || cat.varianceUsd >= 0) continue;
      if (!worst || cat.varianceUsd < worst.cat.varianceUsd) worst = { center, cat };
    }
  }
  if (worst) {
    const vars = {
      category: categoryName(worst.cat.category),
      center: worst.center.costCenter,
      amount: money(-worst.cat.varianceUsd),
      projected: money(worst.cat.projectedUsd),
    };
    body.push({ key: worst.cat.projectedUsd > 0 ? "efc.note.categoryPlanned" : "efc.note.category", vars });
  }
  const unbudgeted = summary.centers.filter((c) => statusOf(c, c.hasActual) === "nobudget");
  if (unbudgeted.length === 1) {
    const c = unbudgeted[0];
    body.push({ key: "efc.note.unbudgeted", vars: { center: c.costCenter, amount: money(c.actualUsd + c.projectedUsd) } });
  } else if (unbudgeted.length > 1) {
    const sum = unbudgeted.reduce((n, c) => n + c.actualUsd + c.projectedUsd, 0);
    body.push({ key: "efc.note.unbudgetedMany", vars: { n: unbudgeted.length, amount: money(sum) } });
  }
  if (body.length === 0) body.push({ key: "efc.note.allOk" });
  return { title, body };
}

export function centerCode(name: string): string {
  const words = name.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  return ((words[0]?.[0] ?? "") + (words[1]?.[0] ?? words[0]?.[1] ?? "")).toLocaleUpperCase("en");
}
