import { sortSiblings } from "@/freight/components/fixed-costs/groupedColumns";
import { groupByParent, type GroupSection } from "@/freight/data/costCenterGroups";
import { costCenterLabel } from "@/freight/data/costCenterLabels";
import { categoryLabel } from "@/freight/data/expenseCategoryLabels";
import type { FixedCostRow } from "@/freight/lib/dataverse/fixedCosts";
import type { BudgetCenterNode } from "@/freight/lib/selectors/budgetGroups";
import { variancePctOf, type PnlAmounts, type PnlCenterNode } from "@/freight/lib/selectors/fixedCostsPnl";
import type { AccountLine } from "./model";


export type SortDir = "asc" | "desc";
export interface EfcSort {
  field: string;
  dir: SortDir;
}

export function nextSort(cur: EfcSort, field: string, numeric: boolean): EfcSort {
  if (cur.field === field) return { field, dir: cur.dir === "asc" ? "desc" : "asc" };
  return { field, dir: numeric ? "desc" : "asc" };
}

const same = (a: EfcSort, b: EfcSort) => a.field === b.field && a.dir === b.dir;
const num = (n: object, field: string): number | null => {
  const v = (n as Record<string, unknown>)[field];
  return typeof v === "number" ? v : null;
};

export type Grouped<T, S> = { kind: "group"; name: string; items: T[]; totals: S } | { kind: "item"; item: T };

export function withGroups<T, S>(
  items: readonly T[],
  canonicalOf: (item: T) => string,
  total: (items: T[]) => S,
  section: GroupSection = "trade",
): Grouped<T, S>[] {
  return groupByParent(items, canonicalOf, section).map((n) => (n.kind === "group" ? { ...n, totals: total(n.items) } : n));
}


export const PNL_SORT: EfcSort = { field: "periodBudgetUsd", dir: "desc" };

export function sortPnlCenters(centers: readonly PnlCenterNode[], sort: EfcSort, locale: string): readonly PnlCenterNode[] {
  if (same(sort, PNL_SORT)) return centers;
  const by = <T extends PnlAmounts>(label: (n: T) => string) => (n: T) => (sort.field === "label" ? label(n) : num(n, sort.field));
  return sortSiblings(centers, by((c) => c.costCenter), sort.dir, locale).map((c) => ({
    ...c,
    categories: sortSiblings(c.categories, by((x) => categoryLabel(x.category)), sort.dir, locale),
  }));
}

export interface PnlGroupTotals extends PnlAmounts {
  hasBudget: boolean;
  hasActual: boolean;
}

export function sumPnl(items: readonly PnlCenterNode[]): PnlGroupTotals {
  const t: PnlGroupTotals = {
    annualBudgetUsd: 0,
    periodBudgetUsd: 0,
    projectedUsd: 0,
    actualUsd: 0,
    varianceUsd: 0,
    variancePct: null,
    hasBudget: false,
    hasActual: false,
  };
  for (const c of items) {
    t.annualBudgetUsd += c.annualBudgetUsd;
    t.periodBudgetUsd += c.periodBudgetUsd;
    t.projectedUsd += c.projectedUsd;
    t.actualUsd += c.actualUsd;
    t.varianceUsd += c.varianceUsd;
    t.hasBudget ||= c.hasBudget;
    t.hasActual ||= c.hasActual;
  }
  t.variancePct = variancePctOf(t.periodBudgetUsd, t.varianceUsd);
  return t;
}

export const groupPnlCenters = (centers: readonly PnlCenterNode[], section?: GroupSection) =>
  withGroups(centers, (c) => c.costCenter, sumPnl, section);


export const BUDGET_SORT: EfcSort = { field: "periodBudgetUsd", dir: "desc" };

export function sortBudgetCenters(centers: readonly BudgetCenterNode[], sort: EfcSort, locale: string): readonly BudgetCenterNode[] {
  if (same(sort, BUDGET_SORT)) return centers;
  const { field, dir } = sort;
  return sortSiblings(centers, (c) => (field === "label" ? c.costCenter : field === "monthCount" ? c.monthCount : num(c, field)), dir, locale).map(
    (c) => ({
      ...c,
      categories: sortSiblings(
        c.categories.map((cat) => ({
          ...cat,
          months: sortSiblings(cat.months, (m) => (field === "label" ? m.monthKey : field === "periodBudgetUsd" ? m.monthlyBudgetUsd : null), dir, locale),
        })),
        (cat) => (field === "label" ? categoryLabel(cat.category) : field === "monthCount" ? cat.months.length : num(cat, field)),
        dir,
        locale,
      ),
    }),
  );
}

export interface BudgetGroupTotals {
  periodBudgetUsd: number;
  annualBudgetUsd: number;
  monthCount: number;
}

export function sumBudget(items: readonly BudgetCenterNode[]): BudgetGroupTotals {
  const months = new Set<string>();
  let period = 0;
  let annual = 0;
  for (const c of items) {
    period += c.periodBudgetUsd;
    annual += c.annualBudgetUsd;
    for (const cat of c.categories) for (const m of cat.months) months.add(m.monthKey);
  }
  return { periodBudgetUsd: period, annualBudgetUsd: annual, monthCount: months.size };
}

export const groupBudgetCenters = (centers: readonly BudgetCenterNode[], section?: GroupSection) =>
  withGroups(centers, (c) => c.costCenter, sumBudget, section);


export interface CenterGroup {
  key: string;
  name: string;
  rows: FixedCostRow[];
  amount: number;
  vouchers: number;
}

export function groupByCenter(rows: readonly FixedCostRow[]): CenterGroup[] {
  const map = new Map<string, CenterGroup>();
  for (const r of rows) {
    const name = costCenterLabel(r.costCenter);
    let g = map.get(name);
    if (!g) map.set(name, (g = { key: name, name, rows: [], amount: 0, vouchers: 0 }));
    g.rows.push(r);
    g.amount += r.amountUsd;
  }
  for (const g of map.values()) g.vouchers = new Set(g.rows.map((r) => r.voucher)).size;
  return [...map.values()].sort((a, b) => b.amount - a.amount);
}

export const ACTUAL_SORT: EfcSort = { field: "amount", dir: "desc" };

export interface CategoryLine {
  key: string;
  amount: number;
  vouchers: number;
  rows: FixedCostRow[];
}

export function categoryLines(rows: readonly FixedCostRow[]): CategoryLine[] {
  const map = new Map<string, CategoryLine>();
  for (const r of rows) {
    let c = map.get(r.category);
    if (!c) map.set(r.category, (c = { key: r.category, amount: 0, vouchers: 0, rows: [] }));
    c.rows.push(r);
    c.amount += r.amountUsd;
  }
  for (const c of map.values()) c.vouchers = new Set(c.rows.map((r) => r.voucher)).size;
  return [...map.values()].sort((a, b) => b.amount - a.amount || categoryLabel(a.key).localeCompare(categoryLabel(b.key), "tr"));
}

export function sortCategoryLines(lines: readonly CategoryLine[], sort: EfcSort, locale: string): readonly CategoryLine[] {
  if (same(sort, ACTUAL_SORT)) return lines;
  const value = (c: CategoryLine) => (sort.field === "label" ? categoryLabel(c.key) : sort.field === "tx" ? c.rows.length : num(c, sort.field));
  return sortSiblings(lines, value, sort.dir, locale);
}

export function sortCenterGroups(groups: readonly CenterGroup[], sort: EfcSort, locale: string): readonly CenterGroup[] {
  if (same(sort, ACTUAL_SORT)) return groups;
  return sortSiblings(groups, (g) => (sort.field === "label" ? g.name : sort.field === "tx" ? g.rows.length : num(g, sort.field)), sort.dir, locale);
}

export function sortAccountLines(lines: readonly AccountLine[], sort: EfcSort, locale: string): readonly AccountLine[] {
  if (same(sort, ACTUAL_SORT)) return lines;
  const value = (a: AccountLine) =>
    sort.field === "label" ? a.name : sort.field === "amount" ? a.actualUsd : sort.field === "tx" ? a.count : null;
  return sortSiblings(lines, value, sort.dir, locale);
}

export interface ActualGroupTotals {
  amount: number;
  rows: number;
  vouchers: number;
}

export function sumActual(items: readonly CenterGroup[]): ActualGroupTotals {
  const vouchers = new Set<string>();
  let amount = 0;
  let rows = 0;
  for (const g of items) {
    amount += g.amount;
    rows += g.rows.length;
    for (const r of g.rows) vouchers.add(r.voucher);
  }
  return { amount, rows, vouchers: vouchers.size };
}

export const groupCenterGroups = (groups: readonly CenterGroup[], section?: GroupSection) =>
  withGroups(groups, (g) => g.name, sumActual, section);

export const flipKey = (key: string) => (prev: ReadonlySet<string>) => {
  const next = new Set(prev);
  if (!next.delete(key)) next.add(key);
  return next;
};
