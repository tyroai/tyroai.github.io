import { CATEGORY_SET } from "@/freight/lib/definitions/definitionsState";
import { getDataverseClient } from "@/freight/lib/dataverse";
import type { DataverseClient } from "@/freight/lib/dataverse/client";
import {
  REPORT_COST_CENTERS,
  clampRange,
  futureMaxIso,
  inFilter,
  loadCompanyNames,
  toIsoDate,
} from "@/freight/lib/dataverse/fixedCosts";
import { isRetiredCostCenter } from "@/freight/lib/dataverse/costCenters";
import { EXPENSE_CATEGORIES } from "@/freight/data/expenseAccounts";
import { categoryKey, isRestrictedCategory } from "@/freight/data/expenseCategoryLabels";
import type { CategoryScope } from "@/freight/lib/dataverse/v2/fixedCostLines";
import { normKey } from "@/freight/lib/keyNorm";

export { normKey };

const BUDGET_SET = "mserp_tryaimonthlybudgetplanningtableentities";



export interface BudgetCostRow {
  companyCode: string;
  companyName: string;
  costCenter: string;
  category: string;
  ledgerCategory?: string;
  monthKey: string;
  fiscalPeriod: string;
  monthlyBudgetUsd: number;
  annualBudgetUsd: number;
}

export interface BudgetCostsResult {
  rows: BudgetCostRow[];
  fetchedAt: number;
}


export interface BudgetWindow {
  from: string;
  to: string;
  firstMonthStart: string;
  lastMonthStart: string;
  singleMonth: boolean;
}

export function budgetMonthWindow(
  rawFrom: string,
  rawTo: string,
  maxIso?: string,
): BudgetWindow {
  const c = clampRange(rawFrom, rawTo, maxIso);
  const a = new Date(`${c.from}T00:00:00`);
  const b = new Date(`${c.to}T00:00:00`);
  const firstMonthStart = new Date(a.getFullYear(), a.getMonth(), 1);
  const lastMonthStart = new Date(b.getFullYear(), b.getMonth(), 1);
  const lastMonthEnd = new Date(b.getFullYear(), b.getMonth() + 1, 0);
  return {
    from: toIsoDate(firstMonthStart),
    to: toIsoDate(lastMonthEnd),
    firstMonthStart: toIsoDate(firstMonthStart),
    lastMonthStart: toIsoDate(lastMonthStart),
    singleMonth: firstMonthStart.getTime() === lastMonthStart.getTime(),
  };
}

export function monthLabel(monthKey: string, locale: string): string {
  const [y, m] = monthKey.split("-");
  const d = new Date(Number(y), Number(m) - 1, 1);
  const name = new Intl.DateTimeFormat(locale, { month: "short" }).format(d);
  return `${name} ${String(y).slice(2)}`;
}


interface RawBudgetRow {
  mserp_trydataareaid?: string | null;
  mserp_costcenter?: string | null;
  mserp_ledgercategory?: string | null;
  mserp_fiscalperioddate?: string | null;
  mserp_annualbudgetamount?: number | null;
  mserp_tryannualbudgetplanning_annualbudgetamount?: number | null;
  mserp_tryannualbudgetplanning_fiscalperiod?: string | null;
}

function monthKeyOf(stamp: string): string {
  const t = Date.parse(stamp);
  if (Number.isNaN(t)) return "";
  const d = new Date(t);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

const warnedOnce = new Set<string>();
function warnOnce(msg: string): void {
  if (warnedOnce.has(msg)) return;
  warnedOnce.add(msg);
  console.warn(`[budgetCosts] ${msg}`);
}

const BUDGET_SELECT = [
  "mserp_trydataareaid",
  "mserp_costcenter",
  "mserp_ledgercategory",
  "mserp_fiscalperioddate",
  "mserp_annualbudgetamount",
  "mserp_tryannualbudgetplanning_annualbudgetamount",
  "mserp_tryannualbudgetplanning_fiscalperiod",
].join(",");

function fallbackFilter(win: BudgetWindow, scope: CategoryScope): string {
  const categories = EXPENSE_CATEGORIES.map(
    (c) => `mserp_ledgercategory eq '${c.replace(/'/g, "''")}'`,
  ).join(" or ");
  return [
    `mserp_fiscalperioddate ge ${win.firstMonthStart}T00:00:00Z`,
    `mserp_fiscalperioddate le ${win.lastMonthStart}T00:00:00Z`,
    ...(scope === "default" ? [`(${categories})`] : []),
  ].join(" and ");
}

async function listWithFilterFallback(
  client: DataverseClient,
  primary: string,
  fallback: string,
) {
  try {
    return await client.listAll<RawBudgetRow>(BUDGET_SET, {
      $select: BUDGET_SELECT,
      $filter: primary,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    warnOnce(`In() süzgeci reddedildi, or-zincirine düşülüyor: ${msg}`);
    return client.listAll<RawBudgetRow>(BUDGET_SET, {
      $select: BUDGET_SELECT,
      $filter: fallback,
    });
  }
}

export async function fetchBudgetCosts(
  rawFrom: string,
  rawTo: string,
  categories: CategoryScope = "default",
  client: DataverseClient = getDataverseClient(),
): Promise<BudgetCostsResult> {
  const win = budgetMonthWindow(rawFrom, rawTo, futureMaxIso());

  const filter = [
    `mserp_fiscalperioddate ge ${win.firstMonthStart}T00:00:00Z`,
    `mserp_fiscalperioddate le ${win.lastMonthStart}T00:00:00Z`,
    ...(categories === "default"
      ? [inFilter("mserp_ledgercategory", EXPENSE_CATEGORIES as readonly string[])]
      : []),
  ].join(" and ");

  const [res, companyNames] = await Promise.all([
    listWithFilterFallback(client, filter, fallbackFilter(win, categories)),
    loadCompanyNames(client).catch(() => new Map<string, string>()),
  ]);

  const rows: BudgetCostRow[] = [];
  for (const r of res.value) {
    const costCenter = normKey(r.mserp_costcenter ?? "");
    if (!REPORT_COST_CENTERS.has(costCenter)) continue;

    const ledgerCategory = normKey(r.mserp_ledgercategory ?? "");
    if (!ledgerCategory) continue;
    const isDefault = CATEGORY_SET.has(ledgerCategory);
    if (categories === "default" && !isDefault) continue;
    if (categories === "open" && isRestrictedCategory(ledgerCategory)) continue;
    const category = isDefault ? ledgerCategory : categoryKey(ledgerCategory);

    const companyCode = (r.mserp_trydataareaid ?? "").trim().toUpperCase();

    const monthKey = monthKeyOf(r.mserp_fiscalperioddate ?? "");
    if (!monthKey) continue;
    if (isRetiredCostCenter(costCenter, monthKey)) continue;

    rows.push({
      companyCode,
      companyName: companyNames.get(companyCode) || companyCode,
      costCenter,
      category,
      ledgerCategory,
      monthKey,
      fiscalPeriod: (r.mserp_tryannualbudgetplanning_fiscalperiod ?? "").trim(),
      monthlyBudgetUsd: Number(r.mserp_annualbudgetamount ?? 0) || 0,
      annualBudgetUsd:
        Number(r.mserp_tryannualbudgetplanning_annualbudgetamount ?? 0) || 0,
    });
  }

  return { rows, fetchedAt: Date.now() };
}
