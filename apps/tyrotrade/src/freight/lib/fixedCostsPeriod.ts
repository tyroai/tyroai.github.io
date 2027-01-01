import { clampRange, currentMonthRange, toIsoDate } from "@/freight/lib/dataverse/fixedCosts";

export function rangeFromPeriodParam(period: string | null | undefined): { from: string; to: string } {
  const m = /^(\d{4})-(\d{2})$/.exec(period ?? "");
  if (!m) return currentMonthRange();
  const y = Number(m[1]);
  const mo = Number(m[2]);
  if (mo < 1 || mo > 12) return currentMonthRange();
  return clampRange(toIsoDate(new Date(y, mo - 1, 1)), toIsoDate(new Date(y, mo, 0)));
}

