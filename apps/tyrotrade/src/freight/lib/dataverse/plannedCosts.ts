import { getDataverseClient } from "@/freight/lib/dataverse";
import { CATEGORY_SET } from "@/freight/lib/definitions/definitionsState";
import type { DataverseClient } from "@/freight/lib/dataverse/client";
import {
  REPORT_COST_CENTERS,
  futureMaxIso,
  inFilter,
  loadCompanyNames,
} from "@/freight/lib/dataverse/fixedCosts";
import { isRetiredCostCenter } from "@/freight/lib/dataverse/costCenters";
import { EXPENSE_CATEGORIES } from "@/freight/data/expenseAccounts";
import {
  budgetMonthWindow,
  normKey,
  type BudgetCostRow,
  type BudgetWindow,
} from "@/freight/lib/dataverse/budgetCosts";

const PLANNED_SET = "mserp_tryaifixedcostprojectentities";

export type PlannedCostRow = BudgetCostRow & {
  description: string;
  dateIso: string;
};

export interface PlannedCostsResult {
  rows: PlannedCostRow[];
  fetchedAt: number;
}

export { budgetMonthWindow as plannedMonthWindow };
export type { BudgetWindow as PlannedWindow };

const PLANNED_SELECT = [
  "mserp_trydataareaid",
  "mserp_costcenter",
  "mserp_ledgercategory",
  "mserp_fiscalperioddate",
  "mserp_annualbudgetamount",
  "mserp_description",
].join(",");

function monthKeyOf(stamp: string): string {
  const t = Date.parse(stamp);
  if (Number.isNaN(t)) return "";
  const d = new Date(t);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

function fiscalPeriodOf(monthKey: string): string {
  const y = Number(monthKey.slice(0, 4));
  const m = Number(monthKey.slice(5, 7));
  if (!y || !m) return "";
  const start = m >= 7 ? y : y - 1;
  return `${start}-${start + 1}`;
}

function fiscalSpan(win: BudgetWindow): { from: string; to: string } {
  const firstFy = fiscalPeriodOf(win.firstMonthStart.slice(0, 7));
  const lastFy = fiscalPeriodOf(win.lastMonthStart.slice(0, 7));
  const startYear = Number(firstFy.split("-")[0]);
  const endYear = Number(lastFy.split("-")[1]);
  return { from: `${startYear}-07-01`, to: `${endYear}-06-01` };
}

const warnedOnce = new Set<string>();
function warnOnce(msg: string): void {
  if (warnedOnce.has(msg)) return;
  warnedOnce.add(msg);
  console.warn(`[plannedCosts] ${msg}`);
}

interface RawPlannedRow {
  mserp_trydataareaid?: string | null;
  mserp_costcenter?: string | null;
  mserp_ledgercategory?: string | null;
  mserp_fiscalperioddate?: string | null;
  mserp_annualbudgetamount?: number | null;
  mserp_description?: string | null;
}

function fallbackFilter(from: string, to: string): string {
  const categories = EXPENSE_CATEGORIES.map(
    (c) => `mserp_ledgercategory eq '${c.replace(/'/g, "''")}'`,
  ).join(" or ");
  return [
    `mserp_fiscalperioddate ge ${from}T00:00:00Z`,
    `mserp_fiscalperioddate le ${to}T00:00:00Z`,
    `(${categories})`,
  ].join(" and ");
}

async function listWithFilterFallback(
  client: DataverseClient,
  primary: string,
  fallback: string,
) {
  try {
    return await client.listAll<RawPlannedRow>(PLANNED_SET, {
      $select: PLANNED_SELECT,
      $filter: primary,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    warnOnce(`In() süzgeci reddedildi, or-zincirine düşülüyor: ${msg}`);
    return client.listAll<RawPlannedRow>(PLANNED_SET, {
      $select: PLANNED_SELECT,
      $filter: fallback,
    });
  }
}

export async function fetchPlannedCosts(
  rawFrom: string,
  rawTo: string,
  client: DataverseClient = getDataverseClient(),
): Promise<PlannedCostsResult> {
  const win = budgetMonthWindow(rawFrom, rawTo, futureMaxIso());
  const span = fiscalSpan(win);

  const filter = [
    `mserp_fiscalperioddate ge ${span.from}T00:00:00Z`,
    `mserp_fiscalperioddate le ${span.to}T00:00:00Z`,
    inFilter("mserp_ledgercategory", EXPENSE_CATEGORIES as readonly string[]),
  ].join(" and ");

  const [res, companyNames] = await Promise.all([
    listWithFilterFallback(client, filter, fallbackFilter(span.from, span.to)),
    loadCompanyNames(client).catch(() => new Map<string, string>()),
  ]);

  interface Staged extends Omit<PlannedCostRow, "annualBudgetUsd"> {
    planKey: string;
  }
  const staged: Staged[] = [];
  for (const r of res.value) {
    const costCenter = normKey(r.mserp_costcenter ?? "");
    if (!REPORT_COST_CENTERS.has(costCenter)) continue;

    const category = normKey(r.mserp_ledgercategory ?? "");
    if (!CATEGORY_SET.has(category)) continue;

    const companyCode = (r.mserp_trydataareaid ?? "").trim().toUpperCase();

    const monthKey = monthKeyOf(r.mserp_fiscalperioddate ?? "");
    if (!monthKey) continue;
    if (isRetiredCostCenter(costCenter, monthKey)) continue;

    const fiscalPeriod = fiscalPeriodOf(monthKey);
    staged.push({
      companyCode,
      companyName: companyNames.get(companyCode) || companyCode,
      costCenter,
      category,
      monthKey,
      fiscalPeriod,
      monthlyBudgetUsd: Number(r.mserp_annualbudgetamount ?? 0) || 0,
      description: (r.mserp_description ?? "").trim(),
      dateIso: (r.mserp_fiscalperioddate ?? "").slice(0, 10),
      planKey: `${costCenter}|${category}|${fiscalPeriod}`,
    });
  }

  const annualByPlan = new Map<string, number>();
  for (const s of staged) {
    annualByPlan.set(s.planKey, (annualByPlan.get(s.planKey) ?? 0) + s.monthlyBudgetUsd);
  }

  const fromKey = win.firstMonthStart.slice(0, 7);
  const toKey = win.lastMonthStart.slice(0, 7);
  const rows: PlannedCostRow[] = [];
  for (const s of staged) {
    if (s.monthKey < fromKey || s.monthKey > toKey) continue;
    const { planKey, ...rest } = s;
    rows.push({ ...rest, annualBudgetUsd: annualByPlan.get(planKey) ?? 0 });
  }

  return { rows, fetchedAt: Date.now() };
}
