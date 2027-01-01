import {
  filterByFinancialYear,
  findFyByKey,
  getFinancialYear,
} from "./financialPeriod";

export type PeriodKey = "monthly" | "quarterly" | "yearly" | "fy" | "all";

export interface PeriodMeta {
  key: PeriodKey;
  label: string;
  days: number | null;
}

export const PERIODS: PeriodMeta[] = [
  { key: "monthly", label: "Aylık", days: 30 },
  { key: "quarterly", label: "Çeyreklik", days: 90 },
  { key: "yearly", label: "Yıllık", days: 365 },
  { key: "fy", label: "Finansal Dönem", days: null },
  { key: "all", label: "Tüm Zamanlar", days: null },
];

export const DEFAULT_PERIOD: PeriodKey = "fy";

export function filterByPeriod<
  T extends { projectDate: string; operationPeriod?: string | null },
>(items: T[], period: PeriodKey, now: Date = new Date()): T[] {
  const meta = PERIODS.find((p) => p.key === period);
  if (!meta || meta.days == null) return items;
  const cutoff = now.getTime() - meta.days * 24 * 60 * 60 * 1000;
  return items.filter((it) => {
    const t = new Date(it.operationPeriod || it.projectDate).getTime();
    return Number.isFinite(t) && t >= cutoff;
  });
}

export function applyPeriodFilter<
  T extends { projectDate: string; operationPeriod?: string | null },
>(
  items: T[],
  period: PeriodKey,
  fyKey: string | null,
  now: Date = new Date()
): T[] {
  if (period === "all") return items;
  if (period === "fy") {
    const fy = (fyKey && findFyByKey(fyKey)) || getFinancialYear(now);
    return filterByFinancialYear(items, fy);
  }
  return filterByPeriod(items, period, now);
}

function localIso(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function periodWindow(
  period: PeriodKey,
  fyKey: string | null,
  now: Date = new Date()
): { from: string; to: string } | null {
  if (period === "all") return null;
  if (period === "fy") {
    const fy = (fyKey && findFyByKey(fyKey)) || getFinancialYear(now);
    return { from: localIso(fy.start), to: localIso(fy.end) };
  }
  const meta = PERIODS.find((p) => p.key === period);
  if (!meta || meta.days == null) return null;
  const from = new Date(now.getTime() - meta.days * 24 * 60 * 60 * 1000);
  return { from: localIso(from), to: localIso(now) };
}
