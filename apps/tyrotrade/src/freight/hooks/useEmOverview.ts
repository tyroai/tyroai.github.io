import * as React from "react";
import { useMsal } from "@azure/msal-react";
import { useLocale } from "@/hooks/useLocale";
import { filterProject } from "@/freight/components/dashboard/kpiBreakdowns";
import type { KpiId } from "@/freight/components/dashboard/KpiDetailDrawer";
import { useActualExpenseRollup } from "@/freight/hooks/useActualExpenseRollup";
import { useEmScopedProjects, useEmSegmentBudgetMap } from "@/freight/hooks/useEmSegmentScope";
import { useOverviewCardState } from "@/freight/hooks/useOverviewCardState";
import { usePendingPayments } from "@/freight/hooks/usePendingPayments";
import { useProjects } from "@/freight/hooks/useProjects";
import { useRealizedByMonth } from "@/freight/hooks/useRealizedByMonth";
import { useVesselDemurrage } from "@/freight/hooks/useVesselDemurrage";
import { useVesselDetention } from "@/freight/hooks/useVesselDetention";
import { findFyByKey, getCurrentFyKey, getFinancialYear } from "@/freight/lib/dashboard/financialPeriod";
import { periodWindow } from "@/freight/lib/dashboard/periods";
import type { Project } from "@/freight/lib/dataverse/entities";
import {
  applyProjectFilter,
  makeEmptyFilters,
  projectFilterCount,
  type ProjectFilterState,
} from "@/freight/lib/filters/projectFilters";
import { aggregatePipelineBuckets } from "@/freight/lib/selectors/aggregate";
import { aggregateRealizedPL } from "@/freight/lib/selectors/monthlyPL";
import { selectStage } from "@/freight/lib/selectors/project";
import {
  buildMonthDetail,
  buildRealizedPLTable,
  type RealizedPLMonthDetail,
  type RealizedPLMonthRow,
} from "@/freight/lib/selectors/realizedPLTable";


export const DASHBOARD_SHIP_PLAN_DEFAULT = true;

const EM_DEFAULT_MAIN_TRADER = "TRD-OGM";
const EM_DEFAULT_STATUS = "Open";

const isDelivered = (p: Project) => p.vesselPlan?.vesselStatus === "Completed" || p.vesselPlan?.vesselStatus === "Closed";
const realizedOnly = (p: Project): Project =>
  isDelivered(p) ? p : { ...p, salesActualUsd: undefined, salesActualQtyTons: undefined, purchaseActualUsd: undefined };

export type EmOverviewModel = ReturnType<typeof useEmOverview>;

export function useEmOverview() {
  const now = React.useMemo(() => new Date(), []);
  const { t, locale } = useLocale();
  const { accounts, instance } = useMsal();
  const account = accounts[0] ?? instance.getActiveAccount() ?? null;
  const fullName = account?.name?.trim() || null;
  const [filters, setFilters] = React.useState<ProjectFilterState>(() => {
    const base = makeEmptyFilters({
      includeWithoutShipPlan: DASHBOARD_SHIP_PLAN_DEFAULT,
      period: "fy",
      includeTerminalPurchase: false,
    });
    base.fyKey = getCurrentFyKey();
    base.mainTraders = new Set([EM_DEFAULT_MAIN_TRADER]);
    base.statuses = new Set([EM_DEFAULT_STATUS]);
    return base;
  });
  const [drawerKpi, setDrawerKpi] = React.useState<KpiId | null>(null);
  const closeDrawer = React.useCallback(() => setDrawerKpi(null), []);

  const [drawerQuery, setDrawerQuery] = React.useState("");
  const deferredDrawerQuery = React.useDeferredValue(drawerQuery);
  const [drawerSortReversed, setDrawerSortReversed] = React.useState(false);
  React.useEffect(() => {
    setDrawerQuery("");
    setDrawerSortReversed(false);
  }, [drawerKpi]);

  const { projects: rawProjects, isEmpty, fetchedAt } = useProjects();
  const allProjects = useEmScopedProjects(rawProjects);

  const projects = React.useMemo(
    () => applyProjectFilter(allProjects, filters, now).map(realizedOnly),
    [allProjects, filters]
  );
  const totalAvailable = allProjects.length;
  const activeFilterCount = projectFilterCount(
    filters,
    DASHBOARD_SHIP_PLAN_DEFAULT
  );
  const totalProjects = projects.length;

  const buckets = React.useMemo(
    () => aggregatePipelineBuckets(projects, now),
    [projects, now]
  );
  const inTransit = buckets.inTransit;
  const loading = buckets.loading;
  const atDischarge = buckets.atDischarge;

  const pipelineLists = React.useMemo(() => {
    const lists = {
      loading: [] as Project[],
      inTransit: [] as Project[],
      atDischarge: [] as Project[],
    };
    for (const p of projects) {
      const stage = selectStage(p, now);
      if (stage === null) continue;
      if (stage === "loading" || stage === "at-loading-port")
        lists.loading.push(p);
      else if (stage === "in-transit") lists.inTransit.push(p);
      else if (stage === "at-discharge-port") lists.atDischarge.push(p);
    }
    return lists;
  }, [projects]);

  const rollup = useActualExpenseRollup();
  const realizedMonthly = useRealizedByMonth();

  const filteredProjids = React.useMemo(
    () => projects.map((p) => p.projectNo).filter(Boolean),
    [projects]
  );

  const realizedCoversFilter = React.useMemo(() => {
    if (filteredProjids.length === 0) return false;
    const computed = new Set(rollup.computedProjids);
    return filteredProjids.every((id) => computed.has(id));
  }, [filteredProjids, rollup.computedProjids]);

  const monthlyCoversFilter = React.useMemo(() => {
    if (filteredProjids.length === 0) return false;
    const computed = new Set(realizedMonthly.computedProjids);
    return filteredProjids.every((id) => computed.has(id));
  }, [filteredProjids, realizedMonthly.computedProjids]);

  const realizedByMonthMap = monthlyCoversFilter
    ? realizedMonthly.byProjectMonth
    : undefined;

  const realizedExpenseByProject = React.useMemo(() => {
    const delivered = new Set(projects.filter(isDelivered).map((p) => p.projectNo));
    const m = new Map<string, number>();
    for (const r of rollup.rows) {
      if (!delivered.has(r.projectNo)) continue;
      m.set(r.projectNo, (m.get(r.projectNo) ?? 0) + r.totalUsd);
    }
    return m;
  }, [rollup.rows, projects]);

  const realizedAgg = React.useMemo(
    () => aggregateRealizedPL(projects, realizedExpenseByProject),
    [projects, realizedExpenseByProject]
  );

  const selectedFy = React.useMemo(
    () => (filters.fyKey && findFyByKey(filters.fyKey)) || getFinancialYear(now),
    [filters.fyKey]
  );
  const fyShortLabel = selectedFy.label;

  const didRequestRef = React.useRef(false);
  const lastSigRef = React.useRef("");
  React.useEffect(() => {
    const sig = [...filteredProjids].sort().join("|");
    if (lastSigRef.current !== sig) {
      lastSigRef.current = sig;
      didRequestRef.current = false;
    }
    if (realizedCoversFilter) {
      didRequestRef.current = false;
      return;
    }
    if (filteredProjids.length === 0 || rollup.isFetching) return;
    if (didRequestRef.current) return;
    didRequestRef.current = true;
    rollup.refresh(filteredProjids);
  }, [filteredProjids, realizedCoversFilter, rollup.isFetching]);

  const handleRealizedRefresh = React.useCallback(() => {
    if (!rollup.isFetching) {
      didRequestRef.current = true;
      rollup.refresh(filteredProjids);
    }
    if (!realizedMonthly.isFetching) {
      realizedMonthly.refresh(filteredProjids);
    }
  }, [rollup, realizedMonthly, filteredProjids]);

  const didRequestMonthlyRef = React.useRef(false);
  const lastMonthlySigRef = React.useRef("");
  React.useEffect(() => {
    const sig = [...filteredProjids].sort().join("|");
    if (lastMonthlySigRef.current !== sig) {
      lastMonthlySigRef.current = sig;
      didRequestMonthlyRef.current = false;
    }
    if (monthlyCoversFilter) {
      didRequestMonthlyRef.current = false;
      return;
    }
    if (filteredProjids.length === 0 || realizedMonthly.isFetching) return;
    if (didRequestMonthlyRef.current) return;
    didRequestMonthlyRef.current = true;
    realizedMonthly.refresh(filteredProjids);
  }, [filteredProjids, monthlyCoversFilter, realizedMonthly.isFetching]);

  const budgetMap = useEmSegmentBudgetMap();
  const realizedTableInvoice = React.useMemo(
    () =>
      buildRealizedPLTable(
        projects,
        realizedExpenseByProject,
        budgetMap,
        now,
        (filters.fyKey && findFyByKey(filters.fyKey)) || getFinancialYear(now),
        t("dash.rpl.total"),
        filters.segments,
        realizedByMonthMap
      ),
    [
      projects,
      realizedExpenseByProject,
      budgetMap,
      filters.fyKey,
      filters.segments,
      realizedByMonthMap,
      t,
    ]
  );
  const pending = usePendingPayments();
  const demurragePeriod = React.useMemo(
    () => periodWindow(filters.period, filters.fyKey, now),
    [filters.period, filters.fyKey]
  );
  const demurrage = useVesselDemurrage(demurragePeriod);
  const detention = useVesselDetention(demurragePeriod);

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    if (!new URLSearchParams(window.location.search).has("demurrageAudit")) {
      return;
    }
    let cancelled = false;
    void (async () => {
      const [audit, dv] = await Promise.all([
        import("@/freight/lib/dataverse/demurrageAudit"),
        import("@/freight/lib/dataverse"),
      ]);
      if (cancelled) return;
      await audit.runDemurrageAudit(dv.getDataverseClient());
    })().catch((err) => console.warn("[demurrageAudit] düştü:", err));
    return () => {
      cancelled = true;
    };
  }, []);
  const overviewCards = useOverviewCardState();

  const [detailMonth, setDetailMonth] =
    React.useState<RealizedPLMonthDetail | null>(null);
  const openMonthDetailInvoice = React.useCallback(
    (row: RealizedPLMonthRow) => {
      setDetailMonth(
        buildMonthDetail(
          projects,
          row.monthKey,
          row.monthLabel,
          realizedExpenseByProject,
          budgetMap,
          filters.segments,
          realizedByMonthMap
        )
      );
    },
    [projects, realizedExpenseByProject, budgetMap, filters.segments, realizedByMonthMap]
  );


  const visibleDrawerCount = React.useMemo(() => {
    if (!drawerKpi) return 0;
    if (!deferredDrawerQuery.trim()) return projects.length;
    let n = 0;
    for (const p of projects) if (filterProject(p, deferredDrawerQuery)) n++;
    return n;
  }, [projects, deferredDrawerQuery, drawerKpi]);

  const greeting = t(getGreetingKey());
  const lastSyncLabel = fetchedAt ? formatSyncTime(fetchedAt) : null;

  const periodScope = React.useMemo<{ label: string; preposition: string }>(() => {
    switch (filters.period) {
      case "fy": {
        const fy =
          (filters.fyKey && findFyByKey(filters.fyKey)) ||
          getFinancialYear(now);
        return {
          label: fy.fullLabel.replace(/^FY\s*/, ""),
          preposition: t("dash.period.fyPreposition"),
        };
      }
      case "monthly":
        return { label: t("dash.period.last30"), preposition: t("dash.period.within") };
      case "quarterly":
        return { label: t("dash.period.last90"), preposition: t("dash.period.within") };
      case "yearly":
        return { label: t("dash.period.last1y"), preposition: t("dash.period.within") };
      case "all":
      default:
        return { label: t("dash.period.allTime"), preposition: t("dash.period.allScope") };
    }
  }, [filters.period, filters.fyKey, now, t]);

  return {
    now, locale, fullName, filters, setFilters,
    drawerKpi, setDrawerKpi, closeDrawer, drawerQuery, setDrawerQuery, deferredDrawerQuery,
    drawerSortReversed, setDrawerSortReversed, visibleDrawerCount,
    isEmpty, allProjects, projects, totalAvailable, activeFilterCount, totalProjects,
    inTransit, loading, atDischarge, pipelineLists,
    rollup, realizedMonthly, realizedCoversFilter, monthlyCoversFilter, realizedExpenseByProject,
    realizedAgg, realizedTableInvoice, handleRealizedRefresh,
    selectedFy, fyShortLabel, periodScope, demurragePeriod,
    pending, demurrage, detention, overviewCards,
    detailMonth, setDetailMonth, openMonthDetailInvoice,
    greeting, lastSyncLabel,
  };
}

function getGreetingKey(): string {
  const h = new Date().getHours();
  if (h < 5) return "dash.greeting.night";
  if (h < 12) return "dash.greeting.morning";
  if (h < 18) return "dash.greeting.day";
  return "dash.greeting.evening";
}

function formatSyncTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const now = new Date();
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  if (sameDay) return `${hh}:${mm}`;
  const dd = String(d.getDate()).padStart(2, "0");
  const mo = String(d.getMonth() + 1).padStart(2, "0");
  return `${dd}.${mo} ${hh}:${mm}`;
}
