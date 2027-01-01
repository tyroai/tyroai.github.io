import type { BudgetPnlMonth, PnlExportYear, RealizedPnlMonth } from "@/freight/data/pnlExports";

export interface Point {
  monthKey: string;
  monthLabel: string;
  axisLabel: string;
  realizedPl: number | null;
  usesNetPl?: boolean;
  budgetPl: number | null;
  realized?: RealizedPnlMonth;
  budget?: BudgetPnlMonth;
}

export interface SeriesColors {
  pos: string;
  budgetPos: string;
}

export function monthLabel(monthKey: string, locale: string): string {
  const [y, m] = monthKey.split("-");
  const d = new Date(Number(y), Number(m) - 1, 1);
  const mon = new Intl.DateTimeFormat(locale, { month: "short" }).format(d);
  return `${mon} ${y.slice(2)}`;
}

export function axisLabel(monthKey: string, locale: string): string {
  const [y, m] = monthKey.split("-");
  const d = new Date(Number(y), Number(m) - 1, 1);
  return new Intl.DateTimeFormat(locale, { month: "short" }).format(d);
}

export function buildPnlPoints(year: PnlExportYear | undefined, locale: string): Point[] {
  if (!year) return [];
  const byMonth = new Map<string, Point>();
  const at = (monthKey: string): Point => {
    let p = byMonth.get(monthKey);
    if (!p) {
      p = {
        monthKey,
        monthLabel: monthLabel(monthKey, locale),
        axisLabel: axisLabel(monthKey, locale),
        realizedPl: null,
        budgetPl: null,
      };
      byMonth.set(monthKey, p);
    }
    return p;
  };
  for (const r of year.realized) {
    const p = at(r.monthKey);
    p.realizedPl = r.netPlUsd ?? r.plUsd;
    p.usesNetPl = r.netPlUsd !== null;
    p.realized = r;
  }
  for (const b of year.budget ?? []) {
    const p = at(b.monthKey);
    p.budgetPl = b.netPlUsd;
    p.budget = b;
  }
  return [...byMonth.values()].sort((a, b) => a.monthKey.localeCompare(b.monthKey));
}

export function pnlTotals(points: Point[]): { realized: number; budget: number } {
  return {
    realized: points.reduce((s, p) => s + (p.realizedPl ?? 0), 0),
    budget: points.reduce((s, p) => s + (p.budgetPl ?? 0), 0),
  };
}
