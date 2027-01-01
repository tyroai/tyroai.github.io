import * as React from "react";
import { useInspectorSegmentScope } from "@/freight/hooks/useInspectorSegmentScope";
import { GlassPanel } from "@/freight/components/glass/GlassPanel";
import { useEntityRows } from "@/freight/hooks/useEntityRows";
import { getDataverseClient } from "@/freight/lib/dataverse";
import { readCache, writeCache } from "@/freight/lib/storage/entityCache";
import { fetchFinancingOrderIds } from "@/freight/lib/dataverse/financingOrders";
import {
  ESTIMATED_EXPENSE_AGGREGATE_CACHE,
  reconcileEstimatedExpense,
  fetchVesselMasterAndEnrichShipCache,
  FINANCING_PURCH_IDS_CACHE,
  FINANCING_SALES_IDS_CACHE,
  getFinancingSalesIdSet,
  fetchRealizedAggregate,
  listAllByInChunked,
  salesIntercompanyFilter,
  PROJECTS_FILTER,
} from "@/freight/lib/dataverse/refreshAll";
import { PURCHASE_SIDE, SALES_SIDE } from "@/freight/lib/dataverse/intercompanyPairs";
import {
  EntityRowsTable,
  sortRows,
  type SortState,
} from "@/freight/components/data-management/EntityRowsTable";
import { RefreshAllButton } from "@/freight/components/data-management/RefreshAllButton";
import { ExcelExportButton } from "@/freight/components/data-management/ExcelExportButton";
import type { ExcelSheetSpec } from "@/freight/lib/export/excelExport";
import { useIsMobile } from "@/hooks/use-mobile";
import { TabStrip, type TabItem } from "@/freight/components/data-management/TabStrip";
import {
  ProjectDetailPanel,
  type ChildTabKey,
  type DetailSource,
} from "@/freight/components/data-management/ProjectDetailPanel";
import { AdvancedFilter } from "@/freight/components/filters/AdvancedFilter";
import { ActiveFilterChips } from "@/freight/components/filters/ActiveFilterChips";
import {
  applyProjectFilter,
  makeEmptyFilters,
  type ProjectFilterState,
} from "@/freight/lib/filters/projectFilters";
import { useProjects } from "@/freight/hooks/useProjects";
import {
  PROJECT_COLUMNS,
  PROJECT_LINE_COLUMNS,
  SUB_PROJECT_COLUMNS,
  SUB_PROJECT_DETAIL_COLUMNS,
  SHIP_COLUMNS,
  SHIP_DISPLAY_COLUMNS,
  CHILD_PROJECT_ID_COLUMNS,
  EXPENSE_COLUMNS,
  EXPENSE_LINE_COLUMNS,
  PURCHASE_COLUMNS,
  PURCHASE_NUMBER_COLUMNS,
  SALES_COLUMNS,
  EXPENSE_LINE_NUMBER_COLUMNS,
  EXPENSE_NUMBER_COLUMNS,
  SALES_NUMBER_COLUMNS,
  BUDGET_COLUMNS,
} from "@/freight/lib/dataverse/columnOrder";
import {
  SEGMENT_BUDGET_BY_MONTH_CACHE,
  aggregateSegmentBudgetByMonth,
} from "@/freight/lib/dataverse/segmentBudget";
import { useProjectExpenseLines } from "@/freight/hooks/useProjectExpenseLines";
import { useProjectEstimatedExpense } from "@/freight/hooks/useProjectEstimatedExpense";
import { useExpenseNames } from "@/freight/hooks/useExpenseNames";
import { expenseLabel } from "@/freight/lib/dataverse/expenseNames";
import { useProjectPurchases } from "@/freight/hooks/useProjectPurchases";
import { useSegmentBudget } from "@/freight/hooks/useSegmentBudget";
import { useLocale } from "@/hooks/useLocale";
import { useTradeDesign } from "@/hooks/useTradeDesign";
import { ProjectsBoard } from "@/freight/components/projects-board/ProjectsBoard";
import {
  BudgetsMaster,
  CacheBanner,
  DataInspectorSearch,
} from "@/freight/components/data-management/InspectorParts";


const ENTITY_SETS = {
  projects: "mserp_extdmoprojecttableentities",
  subProject: "mserp_dmosubprojectentities",
  subProjectDetail: "mserp_dmosubprojectdetailsentities",
  ship: "mserp_dmoaiprojectshiprelationentities",
  lines: "mserp_dmoaiprojectlineentities",
  expense: "mserp_dmoaiotherexpenseentities",
  actualExpense: "mserp_dmoaifrtexpenselinedistlineentities",
  purchase: "mserp_dmoaivendinvoicetransentities",
  sales: "mserp_dmoaicustinvoicetransentities",
  salesTable: "mserp_dmoaisalestableentities",
  purchTable: "mserp_dmoaipurchtableentities",
  vesselTable: "mserp_dmofleetvesseltableentities",
  budget: "mserp_dmoaiprojectbudgetlineentities",
} as const;


type TopTabKey = "projects" | "sub-projects" | "budget";
type SubChildTabKey =
  | "details"
  | "ship"
  | "expense"
  | "actualExpense"
  | "sales"
  | "purchase";


export function DataManagementPage() {
  const { t } = useLocale();
  const design = useTradeDesign();
  const [topTab, setTopTab] = React.useState<TopTabKey>("projects");
  const [childTab, setChildTab] = React.useState<ChildTabKey>("lines");
  const [subChildTab, setSubChildTab] =
    React.useState<SubChildTabKey>("details");

  const [projectFilters, setProjectFilters] = React.useState<ProjectFilterState>(
    () => makeEmptyFilters({ includeWithoutShipPlan: true, period: "all" })
  );
  const [searchQuery, setSearchQuery] = React.useState("");
  const deferredSearch = React.useDeferredValue(searchQuery);
  const matchesSearch = React.useCallback(
    (row: Record<string, unknown>): boolean => {
      const q = deferredSearch.trim().toLowerCase();
      if (!q) return true;
      for (const value of Object.values(row)) {
        if (value == null) continue;
        if (String(value).toLowerCase().includes(q)) return true;
      }
      return false;
    },
    [deferredSearch]
  );

  const { projects: allDomainProjects } = useProjects();
  const [projectSort, setProjectSort] = React.useState<SortState | null>({
    field: "mserp_contractdate",
    direction: "desc",
  });
  const isMobile = useIsMobile();
  const [selectedProjId, setSelectedProjId] = React.useState<string | null>(
    null
  );
  const [selectedSubProjectId, setSelectedSubProjectId] = React.useState<
    string | null
  >(null);

  const projects = useEntityRows<Record<string, unknown>>({
    entitySet: ENTITY_SETS.projects,
    query: {
      $filter: PROJECTS_FILTER,
      $select: PROJECT_COLUMNS.join(","),
      $count: true,
    },
  });
  const ship = useEntityRows<Record<string, unknown>>({
    entitySet: ENTITY_SETS.ship,
    query: { $select: SHIP_COLUMNS.join(","), $count: true },
  });
  const lines = useEntityRows<Record<string, unknown>>({
    entitySet: ENTITY_SETS.lines,
    query: { $select: PROJECT_LINE_COLUMNS.join(","), $count: true },
  });
  const subProjects = useEntityRows<Record<string, unknown>>({
    entitySet: ENTITY_SETS.subProject,
    query: { $select: SUB_PROJECT_COLUMNS.join(","), $count: true },
  });
  const subProjectDetails = useEntityRows<Record<string, unknown>>({
    entitySet: ENTITY_SETS.subProjectDetail,
    query: { $select: SUB_PROJECT_DETAIL_COLUMNS.join(","), $count: true },
  });
  const selectedProject = React.useMemo(() => {
    if (!selectedProjId) return null;
    return (
      projects.rows.find((r) => r.mserp_projid === selectedProjId) ?? null
    );
  }, [projects.rows, selectedProjId]);
  const selectedSegment =
    (selectedProject?.["mserp_dmoprojectsegment"] as string | undefined) ??
    null;

  const expense = useProjectEstimatedExpense(selectedProjId);
  const purchase = useProjectPurchases(selectedProjId);
  const actualExpense = useProjectExpenseLines(selectedProjId);
  const salesQuery = React.useMemo(() => {
    if (!selectedProjId) return { $top: 0 };
    return {
      $filter: `mserp_extdmoprojid eq '${selectedProjId}' and (${salesIntercompanyFilter([selectedProjId])})`,
      $select: SALES_COLUMNS.join(","),
      $orderby: "mserp_invoicedate desc",
      $count: true,
    };
  }, [selectedProjId]);
  const sales = useEntityRows<Record<string, unknown>>({
    entitySet: ENTITY_SETS.sales,
    query: salesQuery,
  });

  React.useEffect(() => {
    if (selectedProjId) {
      void sales.refetch();
    }
  }, [selectedProjId]);

  React.useEffect(() => {
    if (!selectedProjId) return;
    const probe = (
      label: string,
      rows: Record<string, unknown>[],
      fetchedAt: string | null
    ) => {
      if (rows.length > 0) {
        console.log(
          `[${label}] ${selectedProjId}: ${rows.length} satır yüklendi.`
        );
      } else if (fetchedAt) {
        console.log(
          `[${label}] ${selectedProjId}: 0 satır — bu projede bu entity'de kayıt yok.`
        );
      }
    };
    probe("Gerçekleşen Gider", actualExpense.rows, actualExpense.fetchedAt);
    probe("Proje Satınalma", purchase.rows, purchase.fetchedAt);
  }, [
    selectedProjId,
    actualExpense.rows,
    actualExpense.fetchedAt,
    purchase.rows,
    purchase.fetchedAt,
  ]);
  const budget = useSegmentBudget(
    selectedSegment ?? (projects.rows[0]?.["mserp_dmoprojectsegment"] as string | undefined) ?? null
  );

  const { projects: domainProjects, byScope } = useInspectorSegmentScope(allDomainProjects, projects.rows, subProjects.rows);
  const buildExcelSheets = React.useCallback(
    (): ExcelSheetSpec[] => [
      {
        name: t("dm.excel.sheet.projects"),
        rows: byScope(projects.rows, "mserp_projid"),
        columns: PROJECT_COLUMNS,
      },
      {
        name: t("dm.excel.sheet.subProjects"),
        rows: byScope(subProjects.rows, "mserp_projid"),
        columns: SUB_PROJECT_COLUMNS,
      },
      {
        name: t("dm.excel.sheet.lines"),
        rows: byScope(lines.rows, "mserp_projid"),
        columns: PROJECT_LINE_COLUMNS,
      },
      {
        name: t("dm.excel.sheet.ship"),
        rows: byScope(ship.rows, "mserp_dmoshipprojid"),
        columns: SHIP_DISPLAY_COLUMNS,
      },
      {
        name: t("dm.excel.sheet.subProjectDetails"),
        rows: byScope(subProjectDetails.rows, "mserp_subprojectid", "subIds"),
        columns: SUB_PROJECT_DETAIL_COLUMNS,
      },
    ],
    [t, byScope, projects.rows, subProjects.rows, lines.rows, ship.rows, subProjectDetails.rows]
  );

  const refreshSteps = React.useMemo(() => {
    const readProjids = (): string[] => {
      const cached = readCache<Record<string, unknown>>(ENTITY_SETS.projects);
      return (cached?.value ?? [])
        .map((p) => p.mserp_projid as string | undefined)
        .filter((s): s is string => !!s);
    };
    const readAllScopedProjids = (): string[] => {
      const projCache = readCache<Record<string, unknown>>(
        ENTITY_SETS.projects
      );
      const subCache = readCache<Record<string, unknown>>(
        ENTITY_SETS.subProject
      );
      const ids = new Set<string>();
      for (const row of projCache?.value ?? []) {
        const id = row.mserp_projid as string | undefined;
        if (id) ids.add(id);
      }
      for (const row of subCache?.value ?? []) {
        const id = row.mserp_subprojectid as string | undefined;
        if (id) ids.add(id);
      }
      return [...ids];
    };
    return [
      { label: "Projeler", refetch: projects.refetch },
      {
        label: "Proje Satırları",
        refetch: async () => {
          const client = getDataverseClient();
          const projids = readProjids();
          const result = await listAllByInChunked<Record<string, unknown>>(
            client,
            ENTITY_SETS.lines,
            "mserp_projid",
            projids,
            { $select: PROJECT_LINE_COLUMNS.join(","), $count: true }
          );
          writeCache(ENTITY_SETS.lines, {
            fetchedAt: new Date().toISOString(),
            value: result.value,
            totalCount: result.totalCount,
          });
        },
      },
      {
        label: "Alt Projeler",
        refetch: async () => {
          const client = getDataverseClient();
          const projids = readProjids();
          const result = await listAllByInChunked<Record<string, unknown>>(
            client,
            ENTITY_SETS.subProject,
            "mserp_projid",
            projids,
            { $select: SUB_PROJECT_COLUMNS.join(","), $count: true },
            undefined,
            "mserp_dlvmodeid eq 'Gemi'"
          );
          writeCache(ENTITY_SETS.subProject, {
            fetchedAt: new Date().toISOString(),
            value: result.value,
            totalCount: result.totalCount,
          });
        },
      },
      {
        label: "Alt Proje Satırları",
        refetch: async () => {
          const client = getDataverseClient();
          const cached = readCache<Record<string, unknown>>(
            ENTITY_SETS.subProject
          );
          const subIds = (cached?.value ?? [])
            .map((r) => r.mserp_subprojectid as string | undefined)
            .filter((s): s is string => !!s);
          if (subIds.length === 0) {
            writeCache(ENTITY_SETS.subProjectDetail, {
              fetchedAt: new Date().toISOString(),
              value: [],
              totalCount: 0,
            });
            return;
          }
          const result = await listAllByInChunked<Record<string, unknown>>(
            client,
            ENTITY_SETS.subProjectDetail,
            "mserp_subprojectid",
            subIds,
            {
              $select: SUB_PROJECT_DETAIL_COLUMNS.join(","),
              $count: true,
            }
          );
          writeCache(ENTITY_SETS.subProjectDetail, {
            fetchedAt: new Date().toISOString(),
            value: result.value,
            totalCount: result.totalCount,
          });
        },
      },
      {
        label: "Gemi Planı",
        refetch: async () => {
          const client = getDataverseClient();
          const result = await client.listAll<Record<string, unknown>>(
            ENTITY_SETS.ship,
            { $select: SHIP_COLUMNS.join(","), $count: true }
          );
          writeCache(ENTITY_SETS.ship, {
            fetchedAt: new Date().toISOString(),
            value: result.value,
            totalCount: result.totalCount,
          });
        },
      },
      {
        label: "Gemi Bilgileri",
        refetch: async () => {
          const client = getDataverseClient();
          await fetchVesselMasterAndEnrichShipCache(client);
        },
      },
      {
        label: "Tahmini Gider Toplamı",
        refetch: async () => {
          const client = getDataverseClient();
          const projids = readAllScopedProjids();
          const [planRes, headerRes] = await Promise.all([
            listAllByInChunked<Record<string, unknown>>(
              client,
              ENTITY_SETS.expense,
              "mserp_dmoplanprojectid",
              projids,
              { $select: EXPENSE_COLUMNS.join(","), $count: true }
            ),
            listAllByInChunked<Record<string, unknown>>(
              client,
              ENTITY_SETS.expense,
              "mserp_extdmoprojid",
              projids,
              { $select: EXPENSE_COLUMNS.join(","), $count: true }
            ),
          ]);
          const rows = reconcileEstimatedExpense(planRes.value, headerRes.value);
          writeCache(ESTIMATED_EXPENSE_AGGREGATE_CACHE, {
            fetchedAt: new Date().toISOString(),
            value: rows,
            totalCount: rows.length,
          });
        },
      },
      {
        label: "Gerçekleşen Satış",
        refetch: async () => {
          const client = getDataverseClient();
          const ids = await fetchFinancingOrderIds(
            client,
            ENTITY_SETS.salesTable,
            "mserp_salesid"
          );
          writeCache(FINANCING_SALES_IDS_CACHE, {
            fetchedAt: new Date().toISOString(),
            value: ids,
          });
        },
      },
      {
        label: "Gerçekleşen Satınalma",
        refetch: async () => {
          const client = getDataverseClient();
          const ids = await fetchFinancingOrderIds(
            client,
            ENTITY_SETS.purchTable,
            "mserp_purchid"
          );
          writeCache(FINANCING_PURCH_IDS_CACHE, {
            fetchedAt: new Date().toISOString(),
            value: ids,
          });
        },
      },
      {
        label: "Satış Toplamları",
        refetch: async () => {
          const value = await fetchRealizedAggregate(getDataverseClient(), SALES_SIDE, readAllScopedProjids());
          writeCache("salesAggregateByProject", { fetchedAt: new Date().toISOString(), value });
        },
      },
      {
        label: "Satınalma Toplamları",
        refetch: async () => {
          const value = await fetchRealizedAggregate(getDataverseClient(), PURCHASE_SIDE, readAllScopedProjids());
          writeCache("purchaseAggregateByProject", { fetchedAt: new Date().toISOString(), value });
        },
      },
      {
        label: "Bütçe Toplamları",
        refetch: async () => {
          const client = getDataverseClient();
          const result = await client.listAll<Record<string, unknown>>(
            "mserp_dmoaiprojectbudgetlineentities",
            { $select: BUDGET_COLUMNS.join(","), $count: true }
          );
          writeCache(SEGMENT_BUDGET_BY_MONTH_CACHE, {
            fetchedAt: new Date().toISOString(),
            value: aggregateSegmentBudgetByMonth(result.value),
          });
        },
      },
    ];
  }, [projects.refetch]);

  const allowedProjectNos = React.useMemo(() => {
    const filtered = applyProjectFilter(domainProjects, projectFilters);
    return new Set(filtered.map((p) => p.projectNo));
  }, [domainProjects, projectFilters]);

  const allowedParentProjectNos = React.useMemo(() => {
    const result = new Set(allowedProjectNos);
    for (const sub of subProjects.rows) {
      const subId = String(sub.mserp_subprojectid ?? "");
      if (subId && allowedProjectNos.has(subId)) {
        const parentId = String(sub.mserp_projid ?? "");
        if (parentId) result.add(parentId);
      }
    }
    return result;
  }, [allowedProjectNos, subProjects.rows]);

  const visibleProjects = React.useMemo(() => {
    let filtered = projects.rows.filter((r) =>
      allowedParentProjectNos.has(String(r.mserp_projid ?? ""))
    );
    if (deferredSearch.trim()) filtered = filtered.filter(matchesSearch);
    return sortRows(filtered, projectSort);
  }, [
    projects.rows,
    allowedParentProjectNos,
    projectSort,
    deferredSearch,
    matchesSearch,
  ]);

  const selectedVisibleIndex = React.useMemo(() => {
    if (!selectedProjId) return null;
    const i = visibleProjects.findIndex(
      (r) => r.mserp_projid === selectedProjId
    );
    return i >= 0 ? i : null;
  }, [visibleProjects, selectedProjId]);

  const childLines = React.useMemo(
    () =>
      selectedProjId
        ? lines.rows.filter((r) => r["mserp_projid"] === selectedProjId)
        : [],
    [lines.rows, selectedProjId]
  );
  const childShip = React.useMemo(
    () => {
      if (!selectedProjId) return [];
      let rows = ship.rows.filter(
        (r) => r["mserp_dmoshipprojid"] === selectedProjId
      );
      if (deferredSearch.trim()) rows = rows.filter(matchesSearch);
      return rows;
    },
    [ship.rows, selectedProjId, deferredSearch, matchesSearch]
  );
  const expenseCodeList = React.useMemo(
    () =>
      [...new Set(
        (expense.rows ?? []).map((r) => String(r["mserp_dmoexpensetype"] ?? "").trim()),
      )].filter(Boolean),
    [expense.rows],
  );
  const expenseNamesVersion = useExpenseNames("", expenseCodeList);

  const childExpense = React.useMemo(
    () =>
      selectedProjId ? expense.rows : [],
    [expense.rows, selectedProjId]
  );

  const childExpenseNamed = React.useMemo(
    () =>
      childExpense.map((r) => {
        void expenseNamesVersion;
        const code = String(r["mserp_dmoexpensetype"] ?? "").trim();
        const label = code ? expenseLabel("", code) : "";
        return { ...r, mserp_expensename: label === code ? "" : label };
      }),
    [childExpense, expenseNamesVersion],
  );
  const childActualExpense = actualExpense.rows;
  const childPurchase = React.useMemo(
    () =>
      selectedProjId
        ? purchase.rows.filter(
            (r) => r["mserp_purchtable_etgtryprojid"] === selectedProjId
          )
        : [],
    [purchase.rows, selectedProjId]
  );
  const childSales = React.useMemo(() => {
    if (!selectedProjId) return [];
    const projectRows = sales.rows.filter(
      (r) => r["mserp_extdmoprojid"] === selectedProjId
    );
    const financingSet = getFinancingSalesIdSet();
    return financingSet.size > 0
      ? projectRows.filter(
          (r) => !financingSet.has(String(r["mserp_salesid"] ?? ""))
        )
      : projectRows;
  }, [sales.rows, selectedProjId]);

  const scopedSubProjects = React.useMemo(() => {
    let rows = subProjects.rows.filter((r) =>
      allowedParentProjectNos.has(String(r["mserp_projid"] ?? ""))
    );
    if (deferredSearch.trim()) rows = rows.filter(matchesSearch);
    return rows;
  }, [subProjects.rows, allowedParentProjectNos, deferredSearch, matchesSearch]);

  const childSubProjectDetails = React.useMemo(() => {
    if (!selectedSubProjectId) return [];
    return subProjectDetails.rows.filter(
      (r) => r["mserp_subprojectid"] === selectedSubProjectId
    );
  }, [subProjectDetails.rows, selectedSubProjectId]);

  const selectedSubProjectIndex = React.useMemo(() => {
    if (!selectedSubProjectId) return undefined;
    const idx = scopedSubProjects.findIndex(
      (r) => r["mserp_subprojectid"] === selectedSubProjectId
    );
    return idx >= 0 ? idx : undefined;
  }, [scopedSubProjects, selectedSubProjectId]);

  const filteredBudgetRows = React.useMemo(() => {
    if (!selectedProjId || !selectedSegment || selectedSegment.length === 0) {
      return budget.rows;
    }
    return budget.rows.filter((r) => r.mserp_segment === selectedSegment);
  }, [budget.rows, selectedProjId, selectedSegment]);

  const topTabs: TabItem[] = [
    {
      key: "projects",
      label: t("dm.tab.projects"),
      count: visibleProjects.length || projects.rows.length || undefined,
    },
    {
      key: "sub-projects",
      label: t("dm.tab.subProjects"),
      count: scopedSubProjects.length || subProjects.rows.length || undefined,
    },
    {
      key: "budget",
      label: t("dm.tab.budget"),
      count: filteredBudgetRows.length || undefined,
    },
  ];

  const waiting = (busy: boolean, at: string | null, err: unknown, n: number) =>
    !err && (busy || !at) && n === 0;
  const detailSources: Record<ChildTabKey, DetailSource> = {
    lines: { rows: childLines, notFetched: !lines.fetchedAt },
    ship: { rows: childShip, notFetched: !ship.fetchedAt },
    expense: {
      rows: childExpenseNamed,
      pending: waiting(expense.isFetching, expense.fetchedAt, expense.error, childExpense.length),
      error: expense.error,
    },
    actualExpense: {
      rows: childActualExpense,
      pending: waiting(actualExpense.isFetching, actualExpense.fetchedAt, actualExpense.error, childActualExpense.length),
      error: actualExpense.error,
    },
    sales: {
      rows: childSales,
      pending: waiting(sales.isFetching, sales.fetchedAt, sales.error, childSales.length),
      error: sales.error?.message ?? null,
    },
    purchase: {
      rows: childPurchase,
      pending: waiting(purchase.isFetching, purchase.fetchedAt, purchase.error, childPurchase.length),
      error: purchase.error,
    },
  };

  const subChildTabs: TabItem[] = [
    {
      key: "details",
      label: t("dm.tab.subProjectDetails"),
      count: selectedSubProjectId ? childSubProjectDetails.length : null,
    },
    { key: "ship", label: t("dm.tab.ship"), count: selectedSubProjectId ? childShip.length : null },
    {
      key: "expense",
      label: t("dm.tab.expense"),
      count: selectedSubProjectId ? childExpense.length : null,
      pending: !!selectedSubProjectId && detailSources.expense.pending,
    },
    {
      key: "actualExpense",
      label: t("dm.tab.actualExpense"),
      count: selectedSubProjectId ? childActualExpense.length : null,
      pending: !!selectedSubProjectId && detailSources.actualExpense.pending,
    },
    {
      key: "sales",
      label: t("dm.tab.sales"),
      count: selectedSubProjectId ? childSales.length : null,
      pending: !!selectedSubProjectId && detailSources.sales.pending,
    },
    {
      key: "purchase",
      label: t("dm.tab.purchase"),
      count: selectedSubProjectId ? childPurchase.length : null,
      pending: !!selectedSubProjectId && detailSources.purchase.pending,
    },
  ];

  const subProjectsView = (
    <>
            <GlassPanel tone="default" className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl">
              <CacheBanner
                fetchedAt={subProjects.fetchedAt}
                isFetching={subProjects.isFetching}
                loaded={subProjects.loaded}
                count={scopedSubProjects.length}
                totalCount={
                  subProjects.rows.length !== scopedSubProjects.length
                    ? subProjects.rows.length
                    : subProjects.totalCount
                }
                error={subProjects.error}
              />
              <EntityRowsTable
                rows={scopedSubProjects}
                columnOrderId="sub-projects"
                columns={[...SUB_PROJECT_COLUMNS]}
                onRowClick={(row) => {
                  const id = row.mserp_subprojectid as string | undefined;
                  setSelectedSubProjectId((prev) =>
                    prev === id ? null : id ?? null
                  );
                  setSelectedProjId((prev) =>
                    prev === id ? null : id ?? null
                  );
                }}
                selectedIndex={selectedSubProjectIndex}
                emptyText={
                  subProjects.rows.length === 0
                    ? t("dm.empty.notFetched")
                    : t("dm.empty.noSubProjectMatch")
                }
                fill
              />
            </GlassPanel>
            {
}
            <GlassPanel tone="default" className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl">
              <div className="px-3 py-2 border-b border-foreground/[0.04]">
                <TabStrip
                  tabs={subChildTabs}
                  activeKey={subChildTab}
                  onChange={(k) => setSubChildTab(k as SubChildTabKey)}
                />
              </div>
              {subChildTab === "details" && (
                <>
                  <CacheBanner
                    fetchedAt={subProjectDetails.fetchedAt}
                    isFetching={subProjectDetails.isFetching}
                    loaded={subProjectDetails.loaded}
                    count={childSubProjectDetails.length}
                    totalCount={subProjectDetails.totalCount}
                    error={subProjectDetails.error}
                  />
                  <EntityRowsTable
                    rows={childSubProjectDetails}
                    columns={[...SUB_PROJECT_DETAIL_COLUMNS]}
                    emptyText={
                      !selectedSubProjectId
                        ? t("dm.empty.selectSubProject")
                        : subProjectDetails.rows.length === 0
                          ? t("dm.empty.notFetched")
                          : t("dm.empty.sub.details")
                    }
                    fill
                  />
                </>
              )}
              {subChildTab === "ship" && (
                <EntityRowsTable
                  rows={childShip}
                columnOrderId="ship"
                  priorityColumns={SHIP_DISPLAY_COLUMNS}
                  emptyText={
                    selectedSubProjectId
                      ? t("dm.empty.sub.ship")
                      : t("dm.empty.selectSubProject")
                  }
                  fill
                />
              )}
              {subChildTab === "expense" && (
                <EntityRowsTable
                  loading={!!selectedSubProjectId && detailSources.expense.pending}
                  rows={childExpenseNamed}
                columnOrderId="expense"
                  columns={[
                    "mserp_dmoexpensetype",
                    "mserp_expensename",
                    ...EXPENSE_COLUMNS.filter((c) => c !== "mserp_dmoexpensetype"),
                  ]}
                  hideColumns={CHILD_PROJECT_ID_COLUMNS}
                  numberColumns={EXPENSE_NUMBER_COLUMNS}
                  emptyText={
                    selectedSubProjectId
                      ? t("dm.empty.sub.expense")
                      : t("dm.empty.selectSubProject")
                  }
                  fill
                />
              )}
              {subChildTab === "actualExpense" && (
                <EntityRowsTable
                  loading={!!selectedSubProjectId && detailSources.actualExpense.pending}
                  rows={childActualExpense}
                columnOrderId="actual-expense"
                  columns={[...EXPENSE_LINE_COLUMNS, "mserp_refexpenseid"]}
                  numberColumns={EXPENSE_LINE_NUMBER_COLUMNS}
                  hideColumns={CHILD_PROJECT_ID_COLUMNS}
                  emptyText={
                    selectedSubProjectId
                      ? actualExpense.error
                        ? `${t("dm.banner.error")} ${actualExpense.error}`
                        : actualExpense.isFetching
                          ? t("dm.loading")
                          : t("dm.empty.sub.actualExpense")
                      : t("dm.empty.selectSubProject")
                  }
                  fill
                />
              )}
              {subChildTab === "sales" && (
                <EntityRowsTable
                  loading={!!selectedSubProjectId && detailSources.sales.pending}
                  rows={childSales}
                columnOrderId="sales"
                  columns={[...SALES_COLUMNS]}
                  hideColumns={CHILD_PROJECT_ID_COLUMNS}
                numberColumns={SALES_NUMBER_COLUMNS}
                  emptyText={
                    selectedSubProjectId
                      ? sales.rows.length === 0
                        ? t("dm.empty.notFetchedShort")
                        : t("dm.empty.sub.sales")
                      : t("dm.empty.selectSubProject")
                  }
                  fill
                />
              )}
              {subChildTab === "purchase" && (
                <EntityRowsTable
                  loading={!!selectedSubProjectId && detailSources.purchase.pending}
                  rows={childPurchase}
                columnOrderId="purchase"
                  columns={[...PURCHASE_COLUMNS]}
                  hideColumns={CHILD_PROJECT_ID_COLUMNS}
                numberColumns={PURCHASE_NUMBER_COLUMNS}
                  emptyText={
                    selectedSubProjectId
                      ? purchase.rows.length === 0
                        ? t("dm.empty.notFetched")
                        : t("dm.empty.sub.purchase")
                      : t("dm.empty.selectSubProject")
                  }
                  fill
                />
              )}
            </GlassPanel>
          </>
  );
  const budgetView = (
    <BudgetsMaster
            query={budget}
            filteredRows={filteredBudgetRows}
            filterSegment={selectedSegment}
            selectedProjectName={
              selectedProject?.["mserp_projname"] as string | undefined
            }
            selectedProjId={selectedProjId}
            onClearFilter={() => setSelectedProjId(null)}
          />
  );

  if (design !== "classic") {
    return (
      <ProjectsBoard
        datasets={topTabs}
        dataset={topTab}
        onDataset={(k) => setTopTab(k as TopTabKey)}
        otherView={topTab === "budget" ? budgetView : subProjectsView}
        search={searchQuery}
        onSearch={setSearchQuery}
        filter={{ projects: domainProjects, filters: projectFilters, onChange: setProjectFilters }}
        excelSheets={buildExcelSheets}
        refreshSteps={refreshSteps}
        rows={visibleProjects}
        total={projects.rows.length}
        fetchedAt={projects.fetchedAt}
        isFetching={projects.isFetching}
        error={projects.error}
        shipRows={ship.rows}
        sort={projectSort}
        onSort={setProjectSort}
        selected={selectedProject}
        onSelect={setSelectedProjId}
        tab={childTab}
        onTab={setChildTab}
        sources={detailSources}
        subCount={scopedSubProjects.length}
      />
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col gap-3 pb-3">
        {
}
        <GlassPanel tone="default" className="flex shrink-0 flex-col rounded-2xl">
          <div className="order-2 flex flex-wrap items-center gap-3 px-4 pb-2.5 pt-3 sm:order-1">
            <div className="min-w-0 flex-1">
              <TabStrip
                tabs={topTabs}
                activeKey={topTab}
                onChange={(k) => setTopTab(k as TopTabKey)}
              />
            </div>
            {
}
            <div className="hidden shrink-0 items-center gap-1.5 sm:flex">
              <ExcelExportButton variant="quiet" sheets={buildExcelSheets} />
              <RefreshAllButton steps={refreshSteps} />
            </div>
          </div>
          {
}
          <div className="order-1 flex flex-nowrap items-center gap-2 px-3 py-2.5 sm:order-2 sm:border-t sm:border-foreground/[0.06] sm:flex-wrap">
            {
}
            <div className="order-last flex shrink-0 items-center gap-1 sm:hidden">
              <ExcelExportButton variant="quiet" sheets={buildExcelSheets} />
              <RefreshAllButton steps={refreshSteps} />
            </div>
            {
}
            <DataInspectorSearch
              value={searchQuery}
              onChange={setSearchQuery}
            />
            <AdvancedFilter
              projects={domainProjects}
              filters={projectFilters}
              onChange={setProjectFilters}
              shipPlanDefault={true}
              periodDefault="all"
              resultCount={
                topTab === "sub-projects"
                  ? scopedSubProjects.length
                  : topTab === "budget"
                    ? filteredBudgetRows.length
                    : visibleProjects.length
              }
              totalCount={
                topTab === "sub-projects"
                  ? subProjects.rows.length
                  : topTab === "budget"
                    ? budget.rows.length
                    : projects.rows.length
              }
              collapsible
            />
            <ActiveFilterChips
              filters={projectFilters}
              onChange={setProjectFilters}
              periodDefault="all"
            />
          </div>
        </GlassPanel>

        { }
        {topTab === "projects" && (!isMobile || !selectedProjId) && (
          <GlassPanel tone="default" className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl">
            <CacheBanner
              fetchedAt={projects.fetchedAt}
              isFetching={projects.isFetching}
              loaded={projects.loaded}
              count={visibleProjects.length}
              totalCount={
                projects.rows.length !== visibleProjects.length
                  ? projects.rows.length
                  : projects.totalCount
              }
              error={projects.error}
            />
            {
}
            {
}
            <EntityRowsTable
              rows={visibleProjects}
                columnOrderId="projects"
              columns={[...PROJECT_COLUMNS]}
              mobileSummaryColumns={[
                "mserp_projid",
                "mserp_projname",
                "mserp_dmoprojectsegment",
              ]}
              onRowClick={(row) => {
                const id = row.mserp_projid as string | undefined;
                setSelectedProjId((prev) => (prev === id ? null : id ?? null));
              }}
              selectedIndex={selectedVisibleIndex}
              sort={projectSort}
              onSortChange={setProjectSort}
              emptyText={
                projects.rows.length === 0
                  ? t("dm.empty.notFetched")
                  : t("dm.empty.noProjectMatch")
              }
              fill
            />
          </GlassPanel>
        )}
        {topTab === "sub-projects" && subProjectsView}
        {topTab === "budget" && budgetView}
        {topTab === "projects" && (!isMobile || selectedProjId) && (
          <ProjectDetailPanel
            selectedProject={selectedProject}
            tab={childTab}
            onTabChange={setChildTab}
            sources={detailSources}
            onClear={() => setSelectedProjId(null)}
            isMobile={isMobile}
          />
        )}
    </div>
  );
}
