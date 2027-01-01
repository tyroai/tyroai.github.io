import * as React from "react";
import { useSearchParams } from "react-router-dom";
import { rangeFromPeriodParam } from "@/freight/lib/fixedCostsPeriod";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import NumberFlow from "@number-flow/react";
import { HugeiconsIcon } from "@hugeicons/react";
import Alert02Icon from "@hugeicons/core-free-icons/Alert02Icon";
import Building02Icon from "@hugeicons/core-free-icons/Building02Icon";
import DollarCircleIcon from "@hugeicons/core-free-icons/DollarCircleIcon";
import Invoice02Icon from "@hugeicons/core-free-icons/Invoice02Icon";
import ReceiptTextIcon from "@hugeicons/core-free-icons/ReceiptTextIcon";
import RefreshIcon from "@hugeicons/core-free-icons/RefreshIcon";
import SquareLock02Icon from "@hugeicons/core-free-icons/SquareLock02Icon";
import { GlassPanel } from "@/freight/components/glass/GlassPanel";
import { ExcelExportButton } from "@/freight/components/data-management/ExcelExportButton";
import {
  buildPresentationHtml,
  downloadPresentation,
  presentationFileName,
} from "@/freight/lib/export/presentationExport";
import { guardBrand } from "@/freight/lib/export/brandInk";
import { readLightBrand } from "@/freight/lib/export/readBrand";
import { buildPptx } from "@/freight/lib/export/pptxExport";
import { PresentationMenu } from "@/freight/components/fixed-costs/PresentationMenu";
import { EfcHeader, EfcLedgerTop, EfcPnl, EfcTools } from "@/nonagro/fixed-costs/EnergyFixedCosts";
import { EfcLoadingCard, EfcSkeleton } from "@/nonagro/fixed-costs/Loading";
import { EfcActualTop, EfcBudgetTop } from "@/nonagro/fixed-costs/TabTop";
import { EfcTabLedger } from "@/nonagro/fixed-costs/TabLedger";
import { useEfcView } from "@/nonagro/fixed-costs/view";
import { RichTooltip } from "@/freight/components/common/RichTooltip";
import { StatTile } from "@/freight/components/fixed-costs/StatTile";
import { KpiBar } from "@/freight/components/fixed-costs/KpiBar";
import { KpiGrid } from "@/freight/components/fixed-costs/KpiGrid";
import { FixedCostsTabs, type FcTab } from "@/freight/components/fixed-costs/FixedCostsTabs";
import { BudgetTab, type BudgetStats } from "@/freight/components/fixed-costs/BudgetTab";
import { PnlTab } from "@/freight/components/fixed-costs/PnlTab";
import {
  BUDGET_COLUMNS,
  budgetCellText,
  PLANNED_COLUMNS,
  type BudgetField,
} from "@/freight/components/fixed-costs/budgetColumns";
import { groupBudgetRows } from "@/freight/lib/selectors/budgetGroups";
import { useBudgetCosts } from "@/freight/hooks/useBudgetCosts";
import { usePlannedCosts } from "@/freight/hooks/usePlannedCosts";
import { sumAnnualBudget, buildFixedCostsPnl, monthKeysBetween, isOverspent, hasPeriodBudget, variancePctOf, type PnlSummary } from "@/freight/lib/selectors/fixedCostsPnl";
import type { BudgetCostRow } from "@/freight/lib/dataverse/budgetCosts";
import type { PlannedCostRow } from "@/freight/lib/dataverse/plannedCosts";
import type { ExcelSheetSpec } from "@/freight/lib/export/excelExport";
import {
  FixedCostsTable,
  sortFixedCostRows,
  cellText,
  type FixedCostSort,
} from "@/freight/components/fixed-costs/FixedCostsTable";
import {
  applyColumnOrder,
  clearColumnOrder,
  isDefaultOrder,
  readColumnOrder,
  readKpiVisible,
  writeColumnOrder,
  writeKpiVisible,
  DEFAULT_COLUMNS,
  foldTr,
  type FixedCostField,
} from "@/freight/components/fixed-costs/columns";
import { ChevronDown, ChevronUp } from "@/freight/icons";
import {
  applyGroupedOrder,
  clearGroupedOrder,
  isDefaultGroupedOrder,
  readGroupedOrder,
  writeGroupedOrder,
} from "@/freight/components/fixed-costs/groupedColumns";
import { PNL_DEFAULT_COLUMNS } from "@/freight/components/fixed-costs/PnlGroupTable";
import {
  BUDGET_TREE_COLUMNS,
  PLANNED_TREE_COLUMNS,
} from "@/freight/components/fixed-costs/BudgetGroupTable";
import { DateRangePicker } from "@/freight/components/fixed-costs/DateRangePicker";
import {
  ScopedSearch,
  SCOPE_ALL,
  type SearchScope,
} from "@/freight/components/fixed-costs/ScopedSearch";
import {
  LoadingStage,
  STAGE_EXIT_HOLD_MS,
  STAGE_MIN_VISIBLE_MS,
} from "@/freight/components/fixed-costs/LoadingStage";
import { useFixedCosts } from "@/freight/hooks/useFixedCosts";
import type { DateBasis } from "@/freight/lib/dataverse/fixedCosts";
import {
  currentMonthRange,
  clampRange,
  futureMaxIso,
  toIsoDate,
  REPORT_COMPANIES,
  REPORT_COST_CENTER_LIST,
  type FixedCostRow,
} from "@/freight/lib/dataverse/fixedCosts";
import { allCategoryCount, EXPENSE_CATEGORIES, scopeCategoryKeys } from "@/freight/data/expenseAccounts";
import { categoryLabel } from "@/freight/data/expenseCategoryLabels";
import { costCenterLabel, costCenterSearchText } from "@/freight/data/costCenterLabels";
import { useBrandAccent } from "@/freight/hooks/useBrandAccent";
import {
  TONE_EXPENSE,
  TONE_SEA,
  TONE_CARGO,
  TONE_VELOCITY,
} from "@/freight/components/details/AccentIconBadge";
import { AnimatedNumber } from "@/freight/components/dashboard/AnimatedNumber";
import { formatNumber } from "@/freight/lib/format";
import { getNumberLocale } from "@/lib/numberLocale";
import { cn } from "@/lib/utils";
import { useLocale } from "@/hooks/useLocale";
import { useRefreshFeedback } from "@/freight/hooks/useRefreshFeedback";
import { useSectionAccess } from "@/nonagro/useSectionAccess";
import { useShowEmptyCenters } from "@/freight/lib/emptyCentersPref";
import { fetchPlannedCosts } from "@/freight/lib/dataverse/plannedCosts";
import { fetchBudgetCosts, budgetMonthWindow } from "@/freight/lib/dataverse/budgetCosts";
import { startRefreshToast } from "@/lib/refreshToast";
import { fetchFixedCosts, type CategoryScope } from "@/freight/lib/dataverse/v2/fixedCostLines";
import { scopeRowsByCostCenter } from "@/access";
import { rowsOfSection } from "@/freight/lib/dataverse/costCenters";


const ALL_FIELDS: readonly FixedCostField[] = DEFAULT_COLUMNS.map((c) => c.field);

const PNL_ORDER_KEY = "tyrotrade-fixedcosts-pnl-columns-v1";
const BUDGET_ORDER_KEY = "tyrotrade-fixedcosts-budget-columns-v1";
const PLANNED_ORDER_KEY = "tyrotrade-fixedcosts-planned-columns-v1";

const PNL_SCOPE_COLUMNS: readonly { field: string; labelKey: string }[] = [
  { field: "companyName", labelKey: "fc.budget.col.company" },
  { field: "costCenter", labelKey: "fc.budget.col.costCenter" },
  { field: "category", labelKey: "fc.budget.col.category" },
  { field: "voucher", labelKey: "fc.col.voucher" },
  { field: "accountName", labelKey: "fc.col.accountName" },
  { field: "party", labelKey: "fc.col.party" },
  { field: "description", labelKey: "fc.col.description" },
];

type QueryGroups = readonly (readonly string[])[];

function matchGroups(haystack: string, groups: QueryGroups): boolean {
  return groups.some((g) => g.every((tk) => haystack.includes(tk)));
}

const TX_SEARCH_FIELDS = ["companyName", "voucher", "accountName", "party", "description"] as const;

function composePnlSummary(args: {
  budgetRows: readonly BudgetCostRow[];
  actualRows: readonly FixedCostRow[];
  plannedRows: readonly PlannedCostRow[];
  from: string;
  to: string;
  emptyCenters: readonly string[] | undefined;
  emptyCategories?: readonly string[];
  tokens: QueryGroups;
  scope: SearchScope;
  overspentOnly: boolean;
}): PnlSummary {
  const { budgetRows, actualRows, plannedRows, from, to, emptyCenters, emptyCategories, tokens, scope, overspentOnly } = args;

    const months = monthKeysBetween(from, to);
    const summary = buildFixedCostsPnl(budgetRows, actualRows, months, emptyCenters, plannedRows, emptyCategories);
    if (tokens.length === 0 && !overspentOnly) return summary;

    const byCenter = scope === SCOPE_ALL || scope === "costCenter";
    const byCategory = scope === SCOPE_ALL || scope === "category";
    const txFields = TX_SEARCH_FIELDS.filter((f) => scope === SCOPE_ALL || scope === f);
    const txHit = (r: FixedCostRow) => {
      const h = foldTr(txFields.map((f) => String(r[f] ?? "")).join("\n"));
      return matchGroups(h, tokens);
    };
    let keep: typeof summary.centers = [];
    if (tokens.length === 0) keep = summary.centers.slice();
    else
    for (const c of summary.centers) {
      const centerHit =
        byCenter && matchGroups(foldTr(costCenterSearchText(c.costCenter)), tokens);
      if (centerHit) {
        keep.push(c);
        continue;
      }
      const cats: typeof c.categories = [];
      for (const x of c.categories) {
        if (byCategory && matchGroups(foldTr(categoryLabel(x.category)), tokens)) {
          cats.push(x);
          continue;
        }
        if (txFields.length === 0) continue;
        const hits = x.rows.filter(txHit);
        if (hits.length) cats.push({ ...x, matchedRows: hits });
      }
      if (cats.length === 0) continue;
      let b = 0;
      let a = 0;
      let pj = 0;
      let tx = 0;
      let annual = 0;
      for (const x of cats) {
        b += x.periodBudgetUsd;
        a += x.actualUsd;
        pj += x.projectedUsd;
        tx += x.rows.length;
        annual += x.annualBudgetUsd;
      }
      const v = b - pj - a;
      keep.push({
        ...c,
        categories: cats,
        transactionCount: tx,
        hasBudget: hasPeriodBudget(b),
        hasActual: a !== 0 || tx > 0,
        annualBudgetUsd: annual,
        periodBudgetUsd: b,
        actualUsd: a,
        projectedUsd: pj,
        varianceUsd: v,
        variancePct: variancePctOf(b, v),
      });
    }
    if (overspentOnly) keep = keep.filter((c) => isOverspent(c));

    let budgetSum = 0;
    let actualSum = 0;
    let projectedSum = 0;
    let tx = 0;
    let overspend = 0;
    let worst = 0;
    let topOverspend = "";
    for (const c of keep) {
      budgetSum += c.periodBudgetUsd;
      actualSum += c.actualUsd;
      projectedSum += c.projectedUsd;
      tx += c.transactionCount;
      if (isOverspent(c)) {
        overspend++;
        if (c.varianceUsd < worst) {
          worst = c.varianceUsd;
          topOverspend = c.costCenter;
        }
      }
    }
    const variance = budgetSum - projectedSum - actualSum;
    return {
      ...summary,
      centers: keep,
      totals: {
        annualBudgetUsd: summary.totals.annualBudgetUsd,
        periodBudgetUsd: budgetSum,
        actualUsd: actualSum,
        projectedUsd: projectedSum,
        varianceUsd: variance,
        variancePct: variancePctOf(budgetSum, variance),
      },
      overspendCount: overspend,
      topOverspend,
      transactionCount: tx,
    };
  }

export function FixedCostsPage() {
  const { t, locale } = useLocale();
  const reduceMotion = useReducedMotion();
  const pageAccent = useBrandAccent();

  const [searchParams, setSearchParams] = useSearchParams();
  const linkPeriod = searchParams.get("period");
  const [range, setRange] = React.useState(() => rangeFromPeriodParam(linkPeriod));

  const [overspentOnly, setOverspentOnly] = React.useState(() => searchParams.get("over") === "1");

  const clearOverspentOnly = React.useCallback(() => {
    setOverspentOnly(false);
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete("over");
        return next;
      },
      { replace: true },
    );
  }, [setSearchParams]);

  const [dateBasis, setDateBasis] = React.useState<DateBasis>("invoice");
  const [allCategories, setAllCategories] = React.useState(false);
  const { seesPersonnel } = useSectionAccess();
  const catScope: CategoryScope = !allCategories ? "default" : seesPersonnel ? "all" : "open";

  const [tab, setTab] = React.useState<FcTab>("pnl");

  const {
    rows: allRows,
    scannedVouchers,
    fetchedAt,
    isLoading,
    isRefetching,
    progressInfo,
    error,
    refresh,
  } = useFixedCosts(range.from, range.to, {
    enabled: tab === "actual",
    dateBasis,
    categories: catScope,
  });
  const allCatsTab = tab === "actual" || tab === "budget" || tab === "pnl", categoryCount = allCatsTab && allCategories ? allCategoryCount(seesPersonnel) : EXPENSE_CATEGORIES.length;

  const budget = useBudgetCosts(range.from, range.to, { enabled: tab === "budget" || tab === "pnl", categories: catScope });
  const budgetWindow = budget.window;

  const planned = usePlannedCosts(range.from, range.to, {
    enabled: tab === "planned" || tab === "pnl",
  });
  const plannedWindow = planned.window;

  const forecastRange = React.useMemo(() => {
    const first = plannedWindow.lastMonthStart;
    const y = Number(first.slice(0, 4));
    const m = Number(first.slice(5, 7));
    const fyStartYear = m >= 7 ? y : y - 1;
    const pad = (n: number) => String(n).padStart(2, "0");
    const end = new Date(y, m, 0);
    const nextStart = new Date(y, m, 1);
    const nextEnd = new Date(y, m + 1, 0);
    const iso = (d: Date) =>
      `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    return {
      from: `${fyStartYear}-07-01`,
      to: iso(end),
      planFrom: iso(nextStart),
      planTo: iso(nextEnd),
    };
  }, [plannedWindow.lastMonthStart]);


  const pnlActual = useFixedCosts(budgetWindow.from, budgetWindow.to, {
    enabled: tab === "pnl",
    categories: catScope,
  });

  const access = useSectionAccess();
  const energy = access.section === "energy";
  const [efc, efcView, setEfcView] = useEfcView(energy);
  const inSection = React.useCallback(
    <T extends { companyCode: string; costCenter: string }>(rs: readonly T[]): T[] =>
      rowsOfSection(energy ? rs : scopeRowsByCostCenter(rs, access), energy ? "energy" : "trade"),
    [access, energy],
  );
  const rows = React.useMemo(() => inSection(allRows), [allRows, inSection]);
  const budgetRows = React.useMemo(() => inSection(budget.rows), [budget.rows, inSection]);
  const plannedRows = React.useMemo(() => inSection(planned.rows), [planned.rows, inSection]);
  const pnlActualRows = React.useMemo(() => inSection(pnlActual.rows), [pnlActual.rows, inSection]);
  const centerScope = React.useMemo(
    () =>
      energy
        ? new Set([
            ...access.costCenters,
            ...[rows, budgetRows, plannedRows, pnlActualRows].flatMap((rs) => rs.map((r) => r.costCenter)),
          ])
        : access.costCenters,
    [energy, access.costCenters, rows, budgetRows, plannedRows, pnlActualRows],
  );

  const centerTotal = React.useMemo(
    () =>
      centerScope === "all"
        ? new Set(REPORT_COST_CENTER_LIST.map((c) => costCenterLabel(c))).size
        : new Set([...centerScope].map((c) => costCenterLabel(c))).size,
    [centerScope],
  );
  const scopedCenters =
    centerScope === "all" || access.tradeWide
      ? null
      : [...new Set([...centerScope].map((c) => costCenterLabel(c)))].sort();
  const [showEmptyCenters, setShowEmptyCenters] = useShowEmptyCenters(energy);
  const allCanonicalCenters = React.useMemo(
    () =>
      [
        ...new Set(
          (centerScope === "all"
            ? [...REPORT_COST_CENTER_LIST]
            : [...centerScope]
          ).map((c) => costCenterLabel(c)),
        ),
      ].sort(),
    [centerScope],
  );
  const emptyCenters = showEmptyCenters ? allCanonicalCenters : undefined;
  const emptyCategories = React.useMemo(() => (showEmptyCenters && !energy ? scopeCategoryKeys(catScope) : undefined), [showEmptyCenters, energy, catScope]);

  const [sort, setSort] = React.useState<FixedCostSort>({
    field: "category",
    direction: "asc",
  });
  const [columns, setColumns] = React.useState(() => applyColumnOrder(readColumnOrder()));

  const [kpiVisible, setKpiVisible] = React.useState(readKpiVisible);
  const toggleKpi = React.useCallback(() => {
    setKpiVisible((v) => {
      writeKpiVisible(!v);
      return !v;
    });
  }, []);

  const handleReorder = React.useCallback((fields: FixedCostField[]) => {
    writeColumnOrder(fields);
    setColumns(applyColumnOrder(fields));
  }, []);

  const resetColumns = React.useCallback(() => {
    clearColumnOrder();
    setColumns(applyColumnOrder([]));
  }, []);

  const [pnlColumns, setPnlColumns] = React.useState(() =>
    applyGroupedOrder(PNL_DEFAULT_COLUMNS, readGroupedOrder(PNL_ORDER_KEY)),
  );
  const handlePnlReorder = React.useCallback((fields: string[]) => {
    writeGroupedOrder(PNL_ORDER_KEY, fields);
    setPnlColumns(applyGroupedOrder(PNL_DEFAULT_COLUMNS, fields));
  }, []);

  const [plannedColumns, setPlannedColumns] = React.useState(() =>
    applyGroupedOrder(PLANNED_TREE_COLUMNS, readGroupedOrder(PLANNED_ORDER_KEY)),
  );
  const handlePlannedReorder = React.useCallback((fields: string[]) => {
    writeGroupedOrder(PLANNED_ORDER_KEY, fields);
    setPlannedColumns(applyGroupedOrder(PLANNED_TREE_COLUMNS, fields));
  }, []);

  const [budgetColumns, setBudgetColumns] = React.useState(() =>
    applyGroupedOrder(BUDGET_TREE_COLUMNS, readGroupedOrder(BUDGET_ORDER_KEY)),
  );
  const handleBudgetReorder = React.useCallback((fields: string[]) => {
    writeGroupedOrder(BUDGET_ORDER_KEY, fields);
    setBudgetColumns(applyGroupedOrder(BUDGET_TREE_COLUMNS, fields));
  }, []);

  const resetActiveOrder = React.useCallback(() => {
    if (tab === "budget") {
      clearGroupedOrder(BUDGET_ORDER_KEY);
      setBudgetColumns(applyGroupedOrder(BUDGET_TREE_COLUMNS, []));
      return;
    }
    if (tab === "planned") {
      clearGroupedOrder(PLANNED_ORDER_KEY);
      setPlannedColumns(applyGroupedOrder(PLANNED_TREE_COLUMNS, []));
      return;
    }
    if (tab === "pnl") {
      clearGroupedOrder(PNL_ORDER_KEY);
      setPnlColumns(applyGroupedOrder(PNL_DEFAULT_COLUMNS, []));
      return;
    }
    clearColumnOrder();
    setColumns(applyColumnOrder([]));
  }, [tab]);

  const [query, setQuery] = React.useState("");
  const deferredQuery = React.useDeferredValue(query);
  const [scope, setScope] = React.useState<SearchScope>(SCOPE_ALL);
  const searchRef = React.useRef<HTMLInputElement>(null);

  const haystacks = React.useMemo(() => {
    if (scope === SCOPE_ALL) {
      return rows.map((r) =>
        foldTr(
          ALL_FIELDS.map((f) => cellText(r, f)).join("\n") + "\n" + String(r.amountUsd) + "\n" + costCenterSearchText(r.costCenter),
        ),
      );
    }
    const field = scope as FixedCostField;
    return rows.map((r) =>
      foldTr(
        field === "amountUsd"
          ? cellText(r, field) + "\n" + String(r.amountUsd)
          : field === "costCenter" ? costCenterSearchText(r.costCenter) : cellText(r, field),
      ),
    );
  }, [rows, scope, locale]);

  const tokens: QueryGroups = React.useMemo(
    () =>
      foldTr(deferredQuery)
        .split("|")
        .map((g) => g.trim().split(/\s+/).filter(Boolean))
        .filter((g) => g.length > 0),
    [deferredQuery],
  );

  const filteredRows = React.useMemo(() => {
    if (tokens.length === 0) return rows;
    return rows.filter((_, i) => matchGroups(haystacks[i], tokens));
  }, [rows, haystacks, tokens]);

  const sortedRows = React.useMemo(
    () => sortFixedCostRows(filteredRows, sort),
    [filteredRows, sort],
  );

  const searchActive = tokens.length > 0;
  const highlightTokens = React.useMemo(
    () => tokens.flat().filter((tk) => tk.length >= 2),
    [tokens],
  );

  const budgetHaystacks = React.useMemo(() => {
    const fields = BUDGET_COLUMNS.map((c) => c.field);
    if (scope === SCOPE_ALL) {
      return budgetRows.map((r) =>
        foldTr(fields.map((f) => budgetCellText(r, f, locale)).join("\n") + "\n" + costCenterSearchText(r.costCenter)),
      );
    }
    const field = scope as BudgetField;
    return budgetRows.map((r) => foldTr(field === "costCenter" ? costCenterSearchText(r.costCenter) : budgetCellText(r, field, locale)));
  }, [budgetRows, scope, locale]);

  const filteredBudgetRows = React.useMemo(() => {
    if (tokens.length === 0) return budgetRows;
    return budgetRows.filter((_, i) => matchGroups(budgetHaystacks[i], tokens));
  }, [budgetRows, budgetHaystacks, tokens]);

  const budgetTree = React.useMemo(
    () => groupBudgetRows(filteredBudgetRows),
    [filteredBudgetRows],
  );

  const flatBudgetRows = React.useMemo(
    () =>
      [...filteredBudgetRows].sort(
        (a, b) =>
          a.fiscalPeriod.localeCompare(b.fiscalPeriod) ||
          costCenterLabel(a.costCenter).localeCompare(costCenterLabel(b.costCenter), "tr") ||
          a.category.localeCompare(b.category, "tr") ||
          a.monthKey.localeCompare(b.monthKey),
      ),
    [filteredBudgetRows],
  );

  const budgetStats: BudgetStats = React.useMemo(() => {
    let total = 0;
    const centers = new Set<string>();
    const categories = new Set<string>();
    const months = new Set<string>();
    const byCenter = new Map<string, number>();
    for (const r of filteredBudgetRows) {
      total += r.monthlyBudgetUsd;
      centers.add(costCenterLabel(r.costCenter));
      categories.add(r.category);
      months.add(r.monthKey);
      const centerName = costCenterLabel(r.costCenter);
      byCenter.set(centerName, (byCenter.get(centerName) ?? 0) + r.monthlyBudgetUsd);
    }
    let topCenter = "";
    let topAmount = -Infinity;
    for (const [name, amt] of byCenter) {
      if (amt > topAmount) {
        topAmount = amt;
        topCenter = name;
      }
    }
    return {
      total,
      annual: sumAnnualBudget(filteredBudgetRows),
      centers: centers.size,
      categories: categories.size,
      months: months.size,
      topCenter,
    };
  }, [filteredBudgetRows]);

  const plannedHaystacks = React.useMemo(() => {
    const fields = PLANNED_COLUMNS.map((c) => c.field);
    if (scope === SCOPE_ALL) {
      return plannedRows.map((r) =>
        foldTr(fields.map((f) => budgetCellText(r, f, locale)).join("\n") + "\n" + costCenterSearchText(r.costCenter)),
      );
    }
    const field = scope as BudgetField;
    return plannedRows.map((r) => foldTr(field === "costCenter" ? costCenterSearchText(r.costCenter) : budgetCellText(r, field, locale)));
  }, [plannedRows, scope, locale]);

  const filteredPlannedRows = React.useMemo(() => {
    if (tokens.length === 0) return plannedRows;
    return plannedRows.filter((_, i) => matchGroups(plannedHaystacks[i], tokens));
  }, [plannedRows, plannedHaystacks, tokens]);

  const plannedTree = React.useMemo(
    () => groupBudgetRows(filteredPlannedRows),
    [filteredPlannedRows],
  );

  const flatPlannedRows = React.useMemo(
    () =>
      [...filteredPlannedRows].sort(
        (a, b) =>
          a.fiscalPeriod.localeCompare(b.fiscalPeriod) ||
          costCenterLabel(a.costCenter).localeCompare(costCenterLabel(b.costCenter), "tr") ||
          a.category.localeCompare(b.category, "tr") ||
          a.monthKey.localeCompare(b.monthKey),
      ),
    [filteredPlannedRows],
  );

  const plannedStats: BudgetStats = React.useMemo(() => {
    let total = 0;
    const centers = new Set<string>();
    const categories = new Set<string>();
    const months = new Set<string>();
    const byCenter = new Map<string, number>();
    for (const r of filteredPlannedRows) {
      total += r.monthlyBudgetUsd;
      centers.add(costCenterLabel(r.costCenter));
      categories.add(r.category);
      months.add(r.monthKey);
      const centerName = costCenterLabel(r.costCenter);
      byCenter.set(centerName, (byCenter.get(centerName) ?? 0) + r.monthlyBudgetUsd);
    }
    let topCenter = "";
    let topAmount = -Infinity;
    for (const [name, amt] of byCenter) {
      if (amt > topAmount) {
        topAmount = amt;
        topCenter = name;
      }
    }
    return {
      total,
      annual: sumAnnualBudget(filteredPlannedRows),
      centers: centers.size,
      categories: categories.size,
      months: months.size,
      topCenter,
    };
  }, [filteredPlannedRows]);

  const pnlSummary = React.useMemo(
    () =>
      composePnlSummary({
        budgetRows,
        actualRows: pnlActualRows,
        plannedRows,
        from: budgetWindow.from,
        to: budgetWindow.to,
        emptyCenters, emptyCategories,
        tokens,
        scope,
        overspentOnly,
      }),
    [budgetRows, pnlActualRows, plannedRows, budgetWindow.from, budgetWindow.to, tokens, emptyCenters, emptyCategories, scope, overspentOnly],
  );

  const scopeColumns = React.useMemo(() => {
    if (tab === "planned") return PLANNED_COLUMNS;
    if (tab === "budget") return BUDGET_COLUMNS;
    if (tab === "pnl") return PNL_SCOPE_COLUMNS;
    return columns;
  }, [tab, columns]);

  const handleTabChange = React.useCallback(
    (next: FcTab) => {
      setTab(next);
      if (next !== "budget") setRange((r) => clampRange(r.from, r.to));
      const cols =
        next === "budget"
          ? BUDGET_COLUMNS
          : next === "planned"
            ? PLANNED_COLUMNS
            : next === "pnl"
              ? PNL_SCOPE_COLUMNS
              : columns;
      setScope((s) =>
        s === SCOPE_ALL || cols.some((c) => c.field === s) ? s : SCOPE_ALL,
      );
    },
    [columns],
  );

  React.useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable)) return;
      e.preventDefault();
      searchRef.current?.focus();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const stats = React.useMemo(() => {
    let total = 0;
    const companies = new Set<string>();
    const vouchers = new Set<string>();
    for (const r of filteredRows) {
      total += r.amountUsd;
      companies.add(r.companyCode);
      vouchers.add(`${r.companyCode}|${r.voucher}`);
    }
    const accounts = new Set<string>();
    const byCompany = new Map<string, number>();
    for (const r of filteredRows) {
      accounts.add(r.account);
      byCompany.set(r.companyName, (byCompany.get(r.companyName) ?? 0) + r.amountUsd);
    }
    let topCompany = "";
    let topAmount = -Infinity;
    for (const [name, amt] of byCompany) {
      if (amt > topAmount) {
        topAmount = amt;
        topCompany = name;
      }
    }
    return {
      total,
      companies: companies.size,
      vouchers: vouchers.size,
      accounts: accounts.size,
      topCompany,
      avgPerRow: filteredRows.length ? total / filteredRows.length : 0,
      rowsPerVoucher: vouchers.size ? filteredRows.length / vouchers.size : 0,
    };
  }, [filteredRows]);

  const usdCompact = React.useMemo(
    () =>
      new Intl.NumberFormat(getNumberLocale(), {
        style: "currency",
        currency: "USD",
        notation: "compact",
        maximumFractionDigits: 1,
      }),
    [locale],
  );

  const buildExcelSheets = React.useCallback((): ExcelSheetSpec[] => {
    const labels = columns.map((c) => t(c.labelKey));
    return [
      {
        name: t("fc.title"),
        columns: labels,
        rows: sortedRows.map((r) =>
          Object.fromEntries(
            columns.map((c, i) => [
              labels[i],
              c.field === "amountUsd" || c.field === "dayDiff"
                ? (r[c.field] as number)
                : cellText(r, c.field),
            ]),
          ),
        ),
      },
    ];
  }, [columns, sortedRows, t]);

  const buildBudgetSheets = React.useCallback((): ExcelSheetSpec[] => {
    const labels = BUDGET_COLUMNS.map((c) => t(c.labelKey));
    return [
      {
        name: t("fc.tab.budget"),
        columns: labels,
        rows: flatBudgetRows.map((r) =>
          Object.fromEntries(
            BUDGET_COLUMNS.map((c, i) => [
              labels[i],
              c.field === "monthlyBudgetUsd" || c.field === "annualBudgetUsd"
                ? (r[c.field] as number)
                : budgetCellText(r, c.field, locale),
            ]),
          ),
        ),
      },
    ];
  }, [flatBudgetRows, t, locale]);

  const buildPlannedSheets = React.useCallback((): ExcelSheetSpec[] => {
    const labels = PLANNED_COLUMNS.map((c) => t(c.labelKey));
    return [
      {
        name: t("fc.tab.planned"),
        columns: labels,
        rows: flatPlannedRows.map((r) =>
          Object.fromEntries(
            PLANNED_COLUMNS.map((c, i) => [
              labels[i],
              c.field === "monthlyBudgetUsd" || c.field === "annualBudgetUsd"
                ? (r[c.field] as number)
                : budgetCellText(r, c.field, locale),
            ]),
          ),
        ),
      },
    ];
  }, [flatPlannedRows, t, locale]);

  const buildPnlSheets = React.useCallback((): ExcelSheetSpec[] => {
    const L = {
      level: t("fc.pnl.col.level"),
      label: t("fc.pnl.col.label"),
      annual: t("fc.pnl.col.annual"),
      budget: budgetWindow.singleMonth
        ? t("fc.pnl.col.budgetMonth")
        : t("fc.pnl.col.budgetPeriod"),
      projected: t("fc.pnl.col.projected"),
      actual: t("fc.pnl.col.actual"),
      variance: t("fc.pnl.col.variance"),
      pct: t("fc.pnl.col.variancePct"),
    };
    const summaryCols = [L.level, L.label, L.annual, L.budget, L.projected, L.actual, L.variance, L.pct];
    const summaryRows: Record<string, string | number>[] = [];
    for (const c of pnlSummary.centers) {
      summaryRows.push({
        [L.level]: t("fc.pnl.level.center"),
        [L.label]: c.costCenter,
        [L.annual]: c.annualBudgetUsd,
        [L.budget]: c.periodBudgetUsd,
        [L.projected]: c.projectedUsd,
        [L.actual]: c.actualUsd,
        [L.variance]: c.varianceUsd,
        [L.pct]: c.variancePct === null ? "—" : Math.round(c.variancePct),
      });
      for (const cat of c.categories) {
        summaryRows.push({
          [L.level]: t("fc.pnl.level.category"),
          [L.label]: `${c.costCenter} · ${categoryLabel(cat.category)}`,
          [L.annual]: cat.annualBudgetUsd,
          [L.budget]: cat.periodBudgetUsd,
          [L.projected]: cat.projectedUsd,
          [L.actual]: cat.actualUsd,
          [L.variance]: cat.varianceUsd,
          [L.pct]: cat.variancePct === null ? "—" : Math.round(cat.variancePct),
        });
      }
    }
    summaryRows.push({
      [L.level]: "",
      [L.label]: t("fc.pnl.total"),
      [L.annual]: pnlSummary.totals.annualBudgetUsd,
      [L.budget]: pnlSummary.totals.periodBudgetUsd,
      [L.projected]: pnlSummary.totals.projectedUsd,
      [L.actual]: pnlSummary.totals.actualUsd,
      [L.variance]: pnlSummary.totals.varianceUsd,
      [L.pct]:
        pnlSummary.totals.variancePct === null
          ? "—"
          : Math.round(pnlSummary.totals.variancePct),
    });

    const txCols = columns.map((c) => t(c.labelKey));
    const txRows = pnlSummary.centers.flatMap((c) =>
      c.categories.flatMap((cat) =>
        cat.rows.map((r) =>
          Object.fromEntries(
            columns.map((col, i) => [
              txCols[i],
              col.field === "amountUsd" || col.field === "dayDiff"
                ? (r[col.field] as number)
                : cellText(r, col.field),
            ]),
          ),
        ),
      ),
    );

    return [
      { name: t("fc.pnl.sheet.summary"), columns: summaryCols, rows: summaryRows },
      { name: t("fc.tab.actual"), columns: txCols, rows: txRows },
    ];
  }, [pnlSummary, columns, budgetWindow.singleMonth, t]);

  const activeSheets =
    tab === "budget"
      ? buildBudgetSheets
      : tab === "planned"
        ? buildPlannedSheets
        : tab === "pnl"
          ? buildPnlSheets
          : buildExcelSheets;
  const activeFileName =
    tab === "budget"
      ? `tyrotrade-sabit-giderler-butce-${budgetWindow.from}_${budgetWindow.to}`
      : tab === "planned"
        ? `tyrotrade-sabit-giderler-planlanan-${plannedWindow.from}_${plannedWindow.to}`
      : tab === "pnl"
        ? `tyrotrade-sabit-giderler-pnl-${budgetWindow.from}_${budgetWindow.to}`
        : `tyrotrade-sabit-giderler-${range.from}_${range.to}`;
  const src = (label: string, h: { isLoading: boolean; isRefetching: boolean; error: string | null; rows: unknown[] }, ratio?: number) =>
    ({ label: t(label), fetching: h.isLoading || h.isRefetching, error: h.error, rows: h.rows.length, ratio });
  const lines = (h: typeof pnlActual) => src("fc.refresh.step.lines", h, h.isLoading || h.isRefetching ? h.progressInfo.ratio : undefined);
  const actualHook = { isLoading, isRefetching, error, rows: allRows, progressInfo };
  const refreshSources = tab === "budget" ? [src("fc.refresh.step.budget", budget)] : tab === "planned" ? [src("fc.refresh.step.planned", planned)]
    : tab === "pnl" ? [src("fc.refresh.step.budget", budget), src("fc.refresh.step.planned", planned), lines(pnlActual)] : [lines(actualHook as typeof pnlActual)];
  const startRefresh = useRefreshFeedback(refreshSources, t);
  const activeRefresh = React.useCallback(() => startRefresh(() => {
    if (tab === "budget" || tab === "pnl") budget.refresh();
    if (tab === "planned" || tab === "pnl") planned.refresh();
    if (tab === "pnl") pnlActual.refresh();
    if (tab === "actual") refresh();
  }), [startRefresh, tab, budget, planned, pnlActual, refresh]);
  const pnlCenterTotal = React.useMemo(
    () =>
      buildFixedCostsPnl(
        budgetRows,
        pnlActualRows,
        monthKeysBetween(budgetWindow.from, budgetWindow.to),
        emptyCenters,
      ).centers.length,
    [budgetRows, pnlActualRows, budgetWindow.from, budgetWindow.to, emptyCenters],
  );

  const activeFetchedAt =
    tab === "budget"
      ? budget.fetchedAt
      : tab === "planned"
        ? planned.fetchedAt
        : tab === "pnl"
        ? budget.fetchedAt !== null && pnlActual.fetchedAt !== null
          ? Math.max(budget.fetchedAt, pnlActual.fetchedAt)
          : null
        : fetchedAt;

  const activeBusy =
    tab === "budget"
      ? budget.isLoading || budget.isRefetching
      : tab === "planned"
        ? planned.isLoading || planned.isRefetching
        : tab === "pnl"
        ? budget.isLoading || budget.isRefetching || pnlActual.isLoading || pnlActual.isRefetching
        : isLoading || isRefetching;

  const activeLoading =
    tab === "budget"
      ? budget.isLoading
      : tab === "planned"
        ? planned.isLoading
        : tab === "pnl"
        ? budget.isLoading || pnlActual.isLoading
        : isLoading;
  const activeRefetching =
    tab === "budget"
      ? budget.isRefetching
      : tab === "planned"
        ? planned.isRefetching
        : tab === "pnl"
        ? budget.isRefetching || pnlActual.isRefetching
        : isRefetching;
  const activeError =
    tab === "budget"
      ? budget.error
      : tab === "planned"
        ? planned.error
        : tab === "pnl"
        ? (budget.error ?? pnlActual.error)
        : error;
  const activeInitialError = activeFetchedAt === null ? activeError : null;

  const [presBusy, setPresBusy] = React.useState(false);

  const handlePresentation = React.useCallback(async (kind: "html" | "pptx") => {
    setPresBusy(true);
    const kindLabel = t(kind === "pptx" ? "fc.pres.toast.pptx" : "fc.pres.toast.html");
    const toast = startRefreshToast({ title: t("fc.pres.toast.title") });
    toast.progress({ label: `${kindLabel} · ${t("fc.pres.toast.step.data")}`, step: 1, totalSteps: 2, fraction: 0.1 });
    try {
    let summary = overspentOnly
      ? composePnlSummary({
          budgetRows,
          actualRows: pnlActualRows,
          plannedRows,
          from: budgetWindow.from,
          to: budgetWindow.to,
          emptyCenters, emptyCategories,
          tokens,
          scope,
          overspentOnly: false,
        })
      : pnlSummary;
    if (tab !== "pnl") {
      try {
        const [b, a2, pnlPlan] = await Promise.all([
          fetchBudgetCosts(range.from, range.to),
          fetchFixedCosts(budgetWindow.from, budgetWindow.to),
          fetchPlannedCosts(range.from, range.to),
        ]);
        summary = composePnlSummary({
          budgetRows: scopeRowsByCostCenter(b.rows, access),
          actualRows: scopeRowsByCostCenter(a2.rows, access),
          plannedRows: scopeRowsByCostCenter(pnlPlan.rows, access),
          from: budgetWindow.from,
          to: budgetWindow.to,
          emptyCenters, emptyCategories,
          tokens,
          scope,
          overspentOnly: false,
        });
      } catch {
      }
    }

    let nextSummary: PnlSummary | null = null;
    try {
      const nextWindow = budgetMonthWindow(
        forecastRange.planFrom,
        forecastRange.planTo,
        futureMaxIso(),
      );
      const [nb, np, na] = await Promise.all([
        fetchBudgetCosts(nextWindow.from, nextWindow.to),
        fetchPlannedCosts(nextWindow.from, nextWindow.to),
        fetchFixedCosts(nextWindow.from, nextWindow.to),
      ]);
      nextSummary = composePnlSummary({
        budgetRows: scopeRowsByCostCenter(nb.rows, access),
        actualRows: scopeRowsByCostCenter(na.rows, access),
        plannedRows: scopeRowsByCostCenter(np.rows, access),
        from: nextWindow.from,
        to: nextWindow.to,
        emptyCenters: undefined,
        overspentOnly: false,
        tokens: [],
        scope: SCOPE_ALL,
      });
    } catch {
    }
    const raw = readLightBrand();
    const payload = {
      summary,
      nextSummary,
      forecastMonth: forecastRange.planFrom,
      from: budgetWindow.from,
      to: budgetWindow.to,
      singleMonth: budgetWindow.singleMonth,
      brand: guardBrand(raw),
      locale,
      t,
      meta: {
        rawFrom: range.from,
        rawTo: range.to,
        companies: REPORT_COMPANIES.length,
        categories: tab === "pnl" ? categoryCount : EXPENSE_CATEGORIES.length,
        centerTotal,
        scopedCenters,
        query,
        scopeLabel:
          scope === SCOPE_ALL
            ? t("fc.search.scopeAll")
            : (scopeColumns.find((c) => c.field === scope)?.labelKey
                ? t(scopeColumns.find((c) => c.field === scope)!.labelKey)
                : String(scope)),
        showEmptyCenters,
        fetchedAt: activeFetchedAt,
        preparedBy: access.label,
      },
    } as const;
    toast.progress({ label: `${kindLabel} · ${t("fc.pres.toast.step.build")}`, step: 2, totalSteps: 2, fraction: 0.6 });
    const name = presentationFileName(
      budgetWindow.from,
      budgetWindow.to,
      locale,
      t,
      nextSummary ? forecastRange.planFrom : undefined,
    );
    if (kind === "pptx") {
      const blob = buildPptx(payload);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${name}.pptx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 0);
      toast.success({ title: t("fc.pres.toast.done"), detail: `${name}.pptx` });
      return;
    }
    downloadPresentation(buildPresentationHtml(payload), name);
    toast.success({ title: t("fc.pres.toast.done"), detail: `${name}.html` });
    } catch {
      toast.error({ title: t("fc.pres.toast.failed"), detail: t("fc.pres.toast.failedDetail") });
    } finally {
      setPresBusy(false);
    }
  }, [
    pnlSummary,
    budgetWindow.from,
    budgetWindow.to,
    budgetWindow.singleMonth,
    forecastRange.planFrom,
    forecastRange.planTo,
    range.from,
    range.to,
    tab,
    categoryCount,
    tokens,
    emptyCenters, emptyCategories,
    access,
    centerTotal,
    scopedCenters,
    query,
    scope,
    scopeColumns,
    showEmptyCenters,
    activeFetchedAt,
    locale,
    t,
  ]);

  const initialError = activeInitialError !== null;
  const showStage = useStagePresence(activeLoading) || initialError;
  const [panelEl, setPanelEl] = React.useState<HTMLDivElement | null>(null);
  const refetchError = error !== null && fetchedAt !== null;

  const tipDateFmt = React.useMemo(
    () =>
      new Intl.DateTimeFormat(getNumberLocale(), {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      }),
    [locale],
  );

  const timeFmt = React.useMemo(
    () => new Intl.DateTimeFormat(getNumberLocale(), { hour: "2-digit", minute: "2-digit" }),
    [locale],
  );

  const toolActions = (
    <>
              <ExcelExportButton
                variant="quiet"
                sheets={activeSheets}
                fileNameBase={`${activeFileName}${searchActive ? "-filtreli" : ""}`}
              />

              {
}
              {tab === "pnl" && (
                <PresentationMenu busy={presBusy} onPick={handlePresentation} />
              )}

              {
}
              {
}
              <RichTooltip
                icon={RefreshIcon}
                title={t("fc.refresh.tip.title")}
                lead={t("fc.refresh.tip.what")}
                rows={[
                  {
                    label: t("fc.refresh.tip.periodLabel"),
                    value: `${tipDateFmt.format(new Date(`${range.from}T00:00:00`))} – ${tipDateFmt.format(new Date(`${range.to}T00:00:00`))}`,
                  },
                  {
                    label: t("fc.refresh.tip.scopeLabel"),
                    value: t("fc.refresh.tip.scope")
                      .replace("{companies}", String(REPORT_COMPANIES.length))
                      .replace("{categories}", String(categoryCount)),
                  },
                ]}
                note={t("fc.refresh.tip.cache")}
                width={320}
              >
                <button
                  type="button"
                  onClick={activeRefresh}
                  disabled={activeBusy}
                  aria-label={t("fc.refresh")}
                  className={cn(
                    "inline-flex h-9 shrink-0 items-center gap-2 rounded-full border border-foreground/[0.12] px-3 md:px-3.5",
                    "text-[0.8125rem] font-medium text-foreground transition-colors",
                    "hover:bg-foreground/[0.05] active:scale-[0.98]",
                    "disabled:cursor-wait disabled:opacity-60",
                  )}
                >
                  {
}
                  <HugeiconsIcon
                    icon={RefreshIcon}
                    size={16}
                    strokeWidth={1.9}
                    style={{ color: pageAccent.solid }}
                    className={activeBusy ? "animate-spin" : undefined}
                  />
                  <span className="hidden md:inline">{t("fc.refresh")}</span>
                </button>
              </RichTooltip>
    </>
  );

  const actualTiles = (
    <>
                <StatTile
                  label={t("fc.stat.total")}
                  index={0}
                  icon={DollarCircleIcon}
                  tone={TONE_EXPENSE}
                  hint={t("fc.stat.total.hint")
                    .replace("{companies}", String(REPORT_COMPANIES.length))
                    .replace("{categories}", String(categoryCount))}
                  hintNote={t("fc.stat.total.note")}
                  reduceMotion={!!reduceMotion}
                  title={new Intl.NumberFormat(getNumberLocale(), {
                    style: "currency",
                    currency: "USD",
                    maximumFractionDigits: 0,
                  }).format(stats.total)}
                  footer={
                    filteredRows.length ? (
                      <>
                        {t("fc.stat.avgPerRow.label")}{" "}
                        <span className="font-semibold tabular-nums text-foreground/[0.55]">
                          {usdCompact.format(stats.avgPerRow)}
                        </span>
                      </>
                    ) : null
                  }
                >
                  <AnimatedNumber
                    value={stats.total}
                    proportional
                    format={{
                      style: "currency",
                      currency: "USD",
                      notation: "standard",
                      maximumFractionDigits: 0,
                    }}
                  />
                </StatTile>
                <StatTile
                  label={t("fc.stat.rows")}
                  index={1}
                  icon={ReceiptTextIcon}
                  tone={TONE_SEA}
                  hint={t("fc.stat.rows.hint")}
                  reduceMotion={!!reduceMotion}
                  title={formatNumber(filteredRows.length)}
                  footer={
                    stats.accounts ? (
                      <>
                        <span className="font-semibold tabular-nums text-foreground/[0.55]">
                          {formatNumber(stats.accounts)}
                        </span>{" "}
                        {t("fc.stat.accounts.label")}
                      </>
                    ) : null
                  }
                >
                  <AnimatedNumber value={filteredRows.length} preset="count" proportional />
                </StatTile>
                <StatTile
                  label={t("fc.stat.vouchers")}
                  index={2}
                  icon={Invoice02Icon}
                  tone={TONE_CARGO}
                  hint={t("fc.stat.vouchers.hint")}
                  reduceMotion={!!reduceMotion}
                  title={formatNumber(stats.vouchers)}
                  footer={
                    stats.vouchers ? (
                      <>
                        {t("fc.stat.rowsPerVoucher.label")}{" "}
                        <span className="font-semibold tabular-nums text-foreground/[0.55]">
                          {new Intl.NumberFormat(getNumberLocale(), {
                            maximumFractionDigits: 1,
                          }).format(stats.rowsPerVoucher)}
                        </span>
                      </>
                    ) : null
                  }
                >
                  <AnimatedNumber value={stats.vouchers} preset="count" proportional />
                </StatTile>
                <StatTile
                  label={t("fc.stat.companies")}
                  index={3}
                  icon={Building02Icon}
                  tone={TONE_VELOCITY}
                  hint={t("fc.stat.companies.hint").replace("{n}", String(REPORT_COMPANIES.length))}
                  hintNote={t("fc.stat.companies.note")}
                  reduceMotion={!!reduceMotion}
                  title={`${formatNumber(stats.companies)} / ${REPORT_COMPANIES.length}`}
                  meter={{
                    fraction: stats.companies / REPORT_COMPANIES.length,
                    label: t("fc.kpi.meter.companies"),
                  }}
                  footer={
                    stats.topCompany
                      ? t("fc.stat.topSpender").replace("{name}", stats.topCompany)
                      : null
                  }
                >
                  <AnimatedNumber value={stats.companies} preset="count" proportional />
                  <span className="ml-1 text-[0.875rem] font-semibold text-foreground/[0.45]">
                    / {REPORT_COMPANIES.length}
                  </span>
                </StatTile>
    </>
  );

  const tabsEl = <FixedCostsTabs tab={tab} onTabChange={handleTabChange} panelMounted={!!panelEl} />;
  const dateEl = (
    <DateRangePicker
      range={range}
      onChange={setRange}
      basis={tab === "actual" ? dateBasis : undefined}
      onBasisChange={tab === "actual" ? setDateBasis : undefined}
      allowFuture={tab === "budget" || tab === "planned"}
    />
  );
  const searchEl = (
    <ScopedSearch
      query={query}
      onQueryChange={setQuery}
      scope={scope}
      onScopeChange={setScope}
      columns={scopeColumns}
      inputRef={searchRef}
    />
  );
  const matchEl = (
    <>
      {
}
      <span
        aria-live="polite"
        className="whitespace-nowrap text-[0.75rem] tabular-nums text-muted-foreground"
      >
        {searchActive && (
          <motion.span
            initial={reduceMotion ? false : { opacity: 0, x: -4 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.12 }}
            className="inline-block"
          >
            {t("fc.search.matches")
              .replace(
                "{match}",
                formatNumber(
                  tab === "budget"
                    ? filteredBudgetRows.length
                    : tab === "planned"
                      ? filteredPlannedRows.length
                      : tab === "pnl"
                        ? pnlSummary.centers.length
                        : filteredRows.length,
                ),
              )
              .replace(
                "{total}",
                formatNumber(
                  tab === "budget"
                    ? budgetRows.length
                    : tab === "planned"
                      ? plannedRows.length
                      : tab === "pnl"
                        ? pnlCenterTotal
                        : rows.length,
                ),
              )}
          </motion.span>
        )}
      </span>
    </>
  );
  const resetOrderEl =
    (tab === "actual"
      ? !isDefaultOrder(columns)
      : tab === "budget"
        ? !isDefaultGroupedOrder(BUDGET_TREE_COLUMNS, budgetColumns)
        : tab === "planned"
          ? !isDefaultGroupedOrder(PLANNED_TREE_COLUMNS, plannedColumns)
          : !isDefaultGroupedOrder(PNL_DEFAULT_COLUMNS, pnlColumns)) && (
      <button
        type="button"
        onClick={resetActiveOrder}
        className="h-9 shrink-0 rounded-full px-2.5 text-[0.75rem] font-medium text-muted-foreground transition hover:bg-foreground/[0.06] hover:text-foreground md:px-3"
      >
        {t("fc.col.reset")}
      </button>
    );

  const openInActual = (costCenter: string) => {
    handleTabChange("actual");
    setScope("costCenter");
    setQuery(costCenter);
  };
  const filterByValue = (field: string, value: string) => (setScope(field as SearchScope), setQuery(value));
  const efcSplit = efc && tab === "pnl" && efcView === "split";
  const efcLedger = efc && tab === "pnl" && efcView === "ledger";
  const stageProgress = tab === "actual" ? progressInfo : pnlActual.progressInfo;
  const stageFrom = tab === "actual" ? range.from : tab === "planned" ? plannedWindow.from : budgetWindow.from;
  const stageTo = tab === "actual" ? range.to : tab === "planned" ? plannedWindow.to : budgetWindow.to;
  const efcLoading = efc && showStage && !initialError;
  const efcLoadingCard = <EfcLoadingCard progress={stageProgress} from={stageFrom} to={stageTo} />;

  const kpiToggleEl = (
    <>
      {
}
      <button
        type="button"
        onClick={toggleKpi}
        aria-expanded={kpiVisible}
        aria-controls="fc-kpi-cards"
        aria-label={kpiVisible ? t("fc.kpi.toggle.hide") : t("fc.kpi.toggle.show")}
        title={kpiVisible ? t("fc.kpi.toggle.hide") : t("fc.kpi.toggle.show")}
        className={cn(
          tab === "pnl" ? "hidden shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1.5 md:inline-flex" : "ml-auto hidden shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1.5 md:inline-flex",
          "[@media(pointer:coarse)]:min-h-9",
          "text-[0.71875rem] font-semibold tracking-[0.02em] transition-colors",
          "outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
          kpiVisible
            ?
              "hover:bg-foreground/[0.06]"
            :
              "bg-foreground/[0.06] text-muted-foreground hover:text-foreground",
        )}
        style={kpiVisible ? { color: pageAccent.solid } : undefined}
      >
        {kpiVisible ? (
          <ChevronUp className="size-3.5 shrink-0" />
        ) : (
          <ChevronDown className="size-3.5 shrink-0" />
        )}
        <span lang={locale}>{t("fc.kpi.toggle")}</span>
      </button>
    </>
  );

  return (
    <div
      className={cn(
        "flex h-full min-h-0 flex-col gap-3 pb-[env(safe-area-inset-bottom)]",
        "max-md:overflow-y-auto max-md:overscroll-contain",
        efc && "efc",
      )}
      data-efc-tab={efc ? tab : undefined}
    >
        { }
        {
}
        {efc ? (
          <>
            <EfcHeader
              title={t("fc.title")}
              subline={[
                t("fc.subtitle")
                  .replace("{companies}", String(REPORT_COMPANIES.length))
                  .replace("{categories}", String(categoryCount)),
                activeRefetching ? t("fc.refreshing") : activeFetchedAt !== null ? t("fc.updatedAt").replace("{time}", timeFmt.format(activeFetchedAt)) : "",
              ]
                .filter(Boolean)
                .join(" · ")}
              centers={scopedCenters} scopeKey={energy ? "energy" : "scope"}
              view={tab === "pnl" ? efcView : null}
              onView={setEfcView}
              actions={
                <>
                  {tab !== "pnl" && resetOrderEl}
                  {toolActions}
                </>
              }
            />
            <EfcTools
              tabs={tabsEl}
              date={dateEl}
              search={efcSplit ? null : searchEl}
              match={matchEl}
              emptyShown={tab === "pnl" ? showEmptyCenters : null}
              onEmptyShown={setShowEmptyCenters}
              allCategories={allCatsTab ? allCategories : null}
              onAllCategories={setAllCategories}
            />
            {efcLoading ? (
              efcLoadingCard
            ) : tab === "pnl" ? (
              efcLedger && <EfcLedgerTop summary={pnlSummary} win={budgetWindow} />
            ) : tab === "actual" ? (
              <EfcActualTop stats={stats} rows={filteredRows} companyTotal={REPORT_COMPANIES.length} />
            ) : (
              <EfcBudgetTop
                planned={tab === "planned"}
                stats={tab === "planned" ? plannedStats : budgetStats}
                rowCount={(tab === "planned" ? plannedTree : budgetTree).rowCount}
                centerTotal={centerTotal}
              />
            )}
          </>
        ) : (
          <GlassPanel tone="default" className="glass-2xl relative z-30 shrink-0">
            {
}
            <div className="hidden flex-wrap items-start gap-3 px-4 pb-2.5 pt-3 md:flex">
              <div className="mr-auto min-w-0">
                <h1 className="text-[0.9375rem] font-semibold leading-tight tracking-tight">
                  {t("fc.title")}
                </h1>
                {
}
                <p className="mt-0.5 hidden text-[0.75rem] leading-tight text-muted-foreground md:block">
                  {t("fc.subtitle")
                    .replace("{companies}", String(REPORT_COMPANIES.length))
                    .replace("{categories}", String(categoryCount))}
                </p>
              </div>

              <div className="flex items-center gap-1.5">
                {activeFetchedAt !== null && (
                  <span className="hidden text-[0.6875rem] tabular-nums text-muted-foreground md:block">
                    {t("fc.updatedAt").replace("{time}", timeFmt.format(activeFetchedAt))}
                  </span>
                )}

                {resetOrderEl}

                {toolActions}
              </div>
            </div>

            {
}
            {
}
            {scopedCenters && (
              <div className="flex items-start gap-2 border-t border-foreground/[0.06] bg-foreground/[0.03] px-3 py-2">
                <HugeiconsIcon
                  icon={SquareLock02Icon}
                  className="mt-px size-3.5 shrink-0 text-muted-foreground"
                  strokeWidth={1.8}
                />
                <p className="text-[0.75rem] leading-relaxed text-muted-foreground">
                  <span className="font-medium text-foreground/80">
                    {t(access.section ? "access.fixedCosts.energy.title" : "access.fixedCosts.scope.title")}
                  </span>{" "}
                  {t(access.section ? "access.fixedCosts.energy.body" : "access.fixedCosts.scope.body").replace(
                    "{centers}",
                    scopedCenters.join(" · "),
                  )}
                </p>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 border-t border-foreground/[0.06] px-3 py-2.5">
              {tabsEl}

              {dateEl}

              {
}
              <div className="ml-auto flex shrink-0 items-center gap-1 md:hidden">
                {toolActions}
              </div>

              {searchEl}

              {matchEl}

              {
}
              {tab === "pnl" && (
                <label
                  title={t(energy ? "fc.pnl.showEmpty.hint" : "fc.pnl.showEmptyRows.hint")}
                  className={cn(
                    "ml-auto hidden shrink-0 cursor-pointer select-none items-center gap-1.5 rounded-full px-2.5 py-1.5 md:inline-flex",
                    "text-[0.71875rem] font-semibold tracking-[0.02em] transition-colors",
                    showEmptyCenters
                      ? "hover:bg-foreground/[0.06]"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                  style={showEmptyCenters ? { color: pageAccent.solid } : undefined}
                >
                  <input
                    type="checkbox"
                    checked={showEmptyCenters}
                    onChange={(e) => setShowEmptyCenters(e.target.checked)}
                    className="size-3.5 shrink-0 cursor-pointer accent-[var(--brand-via)]"
                  />
                  <span lang={locale}>{t(energy ? "fc.pnl.showEmpty" : "fc.pnl.showEmptyRows")}</span>
                </label>
              )}

              {kpiToggleEl}
            </div>
          </GlassPanel>
        )}

        <AnimatePresence mode="wait" initial={false}>
          {showStage ? (
            <motion.div
              key={`stage-${tab}`}
              className="efc-stage flex min-h-0 flex-1 flex-col gap-3"
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.22 }}
            >
              {efcLoading ? (
                <EfcSkeleton />
              ) : (
                <LoadingStage
                  progress={stageProgress}
                  from={stageFrom}
                  to={stageTo}
                  error={initialError ? activeInitialError : null}
                  onRetry={activeRefresh}
                />
              )}
            </motion.div>
          ) : (
            <motion.div
              key={`content-${tab}`}
              ref={setPanelEl}
              role="tabpanel"
              id={`fc-panel-${tab}`}
              aria-labelledby={`fc-tab-${tab}`}
              initial={reduceMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.2 }}
              aria-busy={activeRefetching}
              className="flex min-h-0 flex-1 flex-col gap-3"
            >
              { }
              {efc && tab !== "pnl" ? (
                <EfcTabLedger tab={tab} budgetTree={budgetTree} plannedTree={plannedTree} actualRows={filteredRows} actualTotal={rows.length} onFilterByValue={filterByValue} error={(tab === "budget" ? budget.error : tab === "planned" ? planned.error : refetchError ? error : null) ?? null} onRetry={activeRefresh} searchActive={searchActive} />
              ) : tab === "budget" ? (
                <BudgetTab
                  kpiVisible={kpiVisible && !efc}
                  columns={budgetColumns}
                  onReorder={handleBudgetReorder}
                  tree={budgetTree}
                  stats={budgetStats}
                  centerTotal={centerTotal}
                  window={budgetWindow}
                  highlight={highlightTokens}
                  reduceMotion={!!reduceMotion}
                  error={budget.error}
                  onRetry={budget.refresh}
                  searchQuery={searchActive ? deferredQuery.trim() : ""}
                  onClearSearch={() => (setQuery(""), searchRef.current?.focus())}
                  onPickLastMonth={() => setRange(lastMonthRange())}
                  onFilterByValue={filterByValue}
                />
              ) : tab === "planned" ? (
                <BudgetTab
                  variant="planned"
                  kpiVisible={kpiVisible && !efc}
                  columns={plannedColumns}
                  onReorder={handlePlannedReorder}
                  tree={plannedTree}
                  stats={plannedStats}
                  centerTotal={centerTotal}
                  window={plannedWindow}
                  highlight={highlightTokens}
                  reduceMotion={!!reduceMotion}
                  error={planned.error}
                  onRetry={planned.refresh}
                  searchQuery={searchActive ? deferredQuery.trim() : ""}
                  onClearSearch={() => (setQuery(""), searchRef.current?.focus())}
                  onPickLastMonth={() => setRange(lastMonthRange())}
                  onFilterByValue={filterByValue}
                />
              ) : tab === "pnl" && efc ? (
                <EfcPnl
                  view={efcView}
                  summary={pnlSummary}
                  win={budgetWindow}
                  error={budget.error ?? pnlActual.error}
                  onRetry={activeRefresh}
                  searchActive={searchActive}
                  overspentOnly={overspentOnly}
                  onClearOverspentOnly={clearOverspentOnly}
                  onOpenInActual={openInActual}
                  onFilterByValue={filterByValue}
                  allCategories={allCategories}
                  search={<div className="efc-search">{searchEl}</div>}
                />
              ) : tab === "pnl" ? (
                <PnlTab
                  kpiVisible={kpiVisible}
                  columns={pnlColumns}
                  onReorder={handlePnlReorder}
                  summary={pnlSummary}
                  window={budgetWindow}
                  reduceMotion={!!reduceMotion}
                  error={budget.error ?? pnlActual.error}
                  onRetry={activeRefresh}
                  searchActive={searchActive}
                  overspentOnly={overspentOnly}
                  onClearOverspentOnly={clearOverspentOnly}
                  onOpenInActual={openInActual}
                  onFilterByValue={filterByValue}
                />
              ) : (
                <>
              { }
              {
}
              <KpiBar
                label={t("fc.stat.total")}
                value={new Intl.NumberFormat(getNumberLocale(), {
                  style: "currency",
                  currency: "USD",
                  maximumFractionDigits: 0,
                }).format(stats.total)}
                moreCount={3}
              >
                {actualTiles}
              </KpiBar>

              {kpiVisible && !efc && <KpiGrid>{actualTiles}</KpiGrid>}

              { }
              <GlassPanel
                tone="default"
                className="fc-surface @container/actual glass-2xl flex min-h-0 flex-1 flex-col overflow-hidden rounded-b-none max-md:flex-none max-md:overflow-visible"
              >
                <StatusStrip
                  isRefetching={isRefetching}
                  progressRatio={progressInfo.ratio}
                  error={refetchError ? error : null}
                  onRetry={refresh}
                  rowCount={rows.length}
                  scannedVouchers={scannedVouchers}
                  basisNote={dateBasis === "created" ? t("fc.date.basis.active") : undefined}
                />
                <FixedCostsTable
                  rows={sortedRows}
                  totalRowCount={rows.length}
                  columns={columns}
                  onReorder={handleReorder}
                  sort={sort}
                  onSortChange={setSort}
                  highlight={highlightTokens}
                  highlightField={scope === SCOPE_ALL ? null : (scope as FixedCostField)}
                  searchQuery={searchActive ? deferredQuery.trim() : ""}
                  onClearSearch={() => (setQuery(""), searchRef.current?.focus())}
                  onFilterByValue={(field, value) => {
                    setScope(field);
                    setQuery(value);
                  }}
                  onPickLastMonth={() => setRange(lastMonthRange())}
                  emptyText={t("fc.empty")}
                />
              </GlassPanel>
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>
    </div>
  );
}


function useStagePresence(isLoading: boolean): boolean {
  const [visible, setVisible] = React.useState(isLoading);
  const shownAtRef = React.useRef(0);

  React.useEffect(() => {
    if (isLoading) {
      shownAtRef.current = Date.now();
      setVisible(true);
      return;
    }
    if (!visible) return;
    const elapsed = Date.now() - shownAtRef.current;
    const wait = Math.max(0, STAGE_MIN_VISIBLE_MS - elapsed) + STAGE_EXIT_HOLD_MS;
    const id = setTimeout(() => setVisible(false), wait);
    return () => clearTimeout(id);
  }, [isLoading, visible]);

  return visible || isLoading;
}


function lastMonthRange(): { from: string; to: string } {
  const now = new Date();
  const first = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const last = new Date(now.getFullYear(), now.getMonth(), 0);
  return clampRange(toIsoDate(first), toIsoDate(last));
}


function StatusStrip({
  isRefetching,
  progressRatio,
  error,
  onRetry,
  rowCount,
  scannedVouchers,
  basisNote,
}: {
  isRefetching: boolean;
  progressRatio: number;
  error: string | null;
  onRetry: () => void;
  rowCount: number;
  scannedVouchers: number;
  basisNote?: string;
}) {
  const { t } = useLocale();
  const accent = useBrandAccent();

  if (error) {
    return (
      <div className="flex items-center gap-2 border-b border-foreground/[0.06] px-3.5 py-2 text-[0.75rem] text-destructive">
        <HugeiconsIcon icon={Alert02Icon} size={15} strokeWidth={2} className="shrink-0" />
        <span className="min-w-0 break-words">
          {t("fc.error")} {error}
        </span>
        <button
          type="button"
          onClick={onRetry}
          className="ml-auto h-7 shrink-0 rounded-full border border-destructive/30 px-3 text-[0.75rem] font-medium transition-colors hover:bg-destructive/10"
        >
          {t("fc.retry")}
        </button>
      </div>
    );
  }

  return (
    <div className="relative border-b border-foreground/[0.06]">
      <div className="flex items-center gap-2 px-3.5 py-2 text-[0.75rem] text-muted-foreground">
        <span className="min-w-0 truncate">
          {t("fc.loaded")
            .replace("{count}", formatNumber(rowCount))
            .replace("{scanned}", formatNumber(scannedVouchers))}
          {
}
          {basisNote && <span className="text-foreground/[0.55]"> · {basisNote}</span>}
        </span>
        {isRefetching && (
          <span className="ml-auto flex shrink-0 items-center gap-1.5 tabular-nums">
            {t("fc.refreshing")}
            <NumberFlow
              value={Math.min(1, Math.max(0, progressRatio))}
              locales={getNumberLocale()}
              format={{ style: "percent", maximumFractionDigits: 0 }}
            />
          </span>
        )}
      </div>
      {
}
      {isRefetching && (
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-[0.125rem] bg-foreground/[0.06]">
          <div
            className="h-full transition-[width] duration-300"
            style={{
              width: `${Math.max(2, Math.round(progressRatio * 100))}%`,
              background: accent.solid,
            }}
          />
        </div>
      )}
    </div>
  );
}
