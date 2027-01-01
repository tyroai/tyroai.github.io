
export interface FinancialYear {
  startYear: number;
  endYear: number;
  start: Date;
  end: Date;
  label: string;
  fullLabel: string;
  key: string;
}

export function getFinancialYear(d: Date = new Date()): FinancialYear {
  const m = d.getMonth();
  const y = d.getFullYear();
  const startYear = m >= 6 ? y : y - 1;
  return makeFY(startYear);
}

export function makeFY(startYear: number): FinancialYear {
  const start = new Date(startYear, 6, 1, 0, 0, 0, 0);
  const end = new Date(startYear + 1, 5, 30, 23, 59, 59, 999);
  const yy1 = String(startYear).slice(-2);
  const yy2 = String(startYear + 1).slice(-2);
  return {
    startYear,
    endYear: startYear + 1,
    start,
    end,
    label: `${yy1}-${yy2}`,
    fullLabel: `FY ${startYear}-${yy2}`,
    key: `${yy1}-${yy2}`,
  };
}

export function lastNFinancialYears(
  now: Date = new Date(),
  n: number = 3
): FinancialYear[] {
  const current = getFinancialYear(now);
  const out: FinancialYear[] = [];
  for (let i = 0; i < n; i++) out.push(makeFY(current.startYear - i));
  return out.reverse();
}

export function findFyByKey(key: string): FinancialYear | null {
  const m = key.match(/^(\d{2})-(\d{2})$/);
  if (!m) return null;
  const yy = parseInt(m[1], 10);
  if (!Number.isFinite(yy)) return null;
  const startYear = 2000 + yy;
  return makeFY(startYear);
}

export function isInFinancialYear(
  date: string | Date,
  fy: FinancialYear
): boolean {
  const t = typeof date === "string" ? new Date(date) : date;
  if (!Number.isFinite(t.getTime())) return false;
  return t >= fy.start && t <= fy.end;
}

export function filterByFinancialYear<
  T extends { projectDate: string; operationPeriod?: string | null },
>(items: T[], fy: FinancialYear): T[] {
  return items.filter((it) =>
    isInFinancialYear(it.operationPeriod || it.projectDate, fy)
  );
}

export function getCurrentFyKey(now: Date = new Date()): string {
  return getFinancialYear(now).key;
}
