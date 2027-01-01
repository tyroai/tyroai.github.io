
export const SEGMENT_BUDGET_BY_MONTH_CACHE = "segmentBudgetByMonth";

import { GROUP_SEGMENT } from "@/lib/fixtures/world";
export const BUDGET_EXCLUDED_SEGMENTS = new Set([GROUP_SEGMENT]);

export interface SegmentBudgetMonthRow {
  segment: string;
  monthKey: string;
  netUsd: number;
}

function categorySign(rawCategory: string): number {
  const c = rawCategory.trim().toLowerCase();
  if (c.startsWith("sales")) return +1;
  if (
    c.startsWith("purchase") ||
    c.startsWith("trade") ||
    c.startsWith("other fixed") ||
    c.startsWith("finance") ||
    c.startsWith("depreciation")
  ) {
    return -1;
  }
  return 0;
}

function monthKeyOf(isoDate: unknown): string | null {
  if (typeof isoDate !== "string" || !isoDate) return null;
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return null;
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function aggregateSegmentBudgetByMonth(
  rows: Record<string, unknown>[]
): SegmentBudgetMonthRow[] {
  const map = new Map<string, SegmentBudgetMonthRow>();
  for (const r of rows) {
    const segment = String(r.mserp_segment ?? "").trim();
    if (!segment) continue;
    const monthKey = monthKeyOf(r.mserp_year);
    if (!monthKey) continue;
    const sign = categorySign(String(r.mserp_projectexpenseid ?? ""));
    if (sign === 0) continue;
    const amount = Number(r.mserp_amount) || 0;
    const key = `${segment}::${monthKey}`;
    const existing = map.get(key);
    if (existing) existing.netUsd += sign * amount;
    else map.set(key, { segment, monthKey, netUsd: sign * amount });
  }
  return [...map.values()];
}

export function buildSegmentBudgetMap(
  rows: SegmentBudgetMonthRow[]
): Map<string, Map<string, number>> {
  const map = new Map<string, Map<string, number>>();
  for (const r of rows) {
    let inner = map.get(r.segment);
    if (!inner) {
      inner = new Map<string, number>();
      map.set(r.segment, inner);
    }
    inner.set(r.monthKey, (inner.get(r.monthKey) ?? 0) + r.netUsd);
  }
  return map;
}

export function budgetForMonth(
  budgetMap: Map<string, Map<string, number>>,
  segments: Iterable<string>,
  monthKey: string
): number {
  let total = 0;
  const seen = new Set<string>();
  for (const s of segments) {
    if (!s || seen.has(s)) continue;
    seen.add(s);
    total += budgetMap.get(s)?.get(monthKey) ?? 0;
  }
  return total;
}
