import type { PnlExportYear, RealizedPnlMonth } from "@/freight/data/pnlExports";


export function latestPnlYear(
  data: Record<string, PnlExportYear>,
  fy: string,
  needBudget = false,
): string | null {
  const years = Object.keys(data)
    .filter((y) => (needBudget ? !!data[y].budget : true))
    .sort()
    .reverse();
  return years.find((y) => y !== fy) ?? null;
}

export function fyMonthRange(fy: string, locale: string): string {
  const startYY = Number(fy.split("-")[0]);
  if (!Number.isFinite(startYY)) return fy;
  const mon = (d: Date) => new Intl.DateTimeFormat(locale, { month: "short" }).format(d);
  const from = new Date(2000 + startYY, 6, 1);
  const to = new Date(2000 + startYY + 1, 5, 1);
  return `${mon(from)} ${startYY} — ${mon(to)} ${startYY + 1}`;
}

export interface RealizedSums {
  pl: number;
  revenue: number;
  qty: number;
  ebitda: number;
  usesNet: boolean;
}

export function pnlRealizedSums(rows: RealizedPnlMonth[]): RealizedSums {
  return rows.reduce<RealizedSums>(
    (a, r) => ({
      pl: a.pl + (r.netPlUsd ?? r.plUsd),
      revenue: a.revenue + r.revenueUsd,
      qty: a.qty + r.qtyTons,
      ebitda: a.ebitda + r.ebitdaUsd,
      usesNet: a.usesNet || r.netPlUsd !== null,
    }),
    { pl: 0, revenue: 0, qty: 0, ebitda: 0, usesNet: false },
  );
}
