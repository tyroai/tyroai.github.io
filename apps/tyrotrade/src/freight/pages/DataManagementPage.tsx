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

/* ─────────── Entity sets + filters ─────────── */

const ENTITY_SETS = {
  projects: "mserp_etgtryprojecttableentities",
  // Sub-project rows — projeyi sefer/dönem leg'lerine bölen alt
  // satırlar. FK = `mserp_projid`. Scope: cache'teki projeler.
  subProject: "mserp_trysubprojectentities",
  // Sub-project detail rows — alt-projenin itinerary/leg satırları.
  // FK = `mserp_subprojectid`. Scope: cache'teki alt-projeler.
  subProjectDetail: "mserp_trysubprojectdetailsentities",
  ship: "mserp_tryaiprojectshiprelationentities",
  lines: "mserp_tryaiprojectlineentities",
  // Estimated expense — source entity for the "Tahmini Gider Toplamı"
  // refresh-time aggregate. The aggregate is the only thing cached
  // tenant-wide (composer's `costEstimate.totalUsd` reads it). Raw
  // line lists (per project) come on-demand from
  // `useProjectEstimatedExpense`.
  expense: "mserp_tryaiotherexpenseentities",
  // Realised expense distribution lines — fetched per-selected-project
  // on-demand via the 3-step chain in `useProjectExpenseLines`.
  actualExpense: "mserp_tryaifrtexpenselinedistlineentities",
  // Realised project purchases — vendor invoice transactions. Fetched
  // per-selected-project on-demand via `useProjectPurchases`. Master
  // cache retired (sub-project union scope pushed it past quota).
  purchase: "mserp_tryaivendinvoicetransentities",
  // Customer invoice transactions (posted invoices), filtered per-project.
  // Replaced earlier salesline entity which mostly carried the same data
  // but in unposted form; invoice trans are the realised "actual" sales.
  sales: "mserp_tryaicustinvoicetransentities",
  // Sales / purchase order header tables — joined to invoice trans
  // rows on `mserp_salesid` / `mserp_purchid` to identify financing
  // (mserp_etgordertype === 'Finansman') orders, whose invoice rows
  // are excluded from realised totals.
  salesTable: "mserp_tryaisalestableentities",
  purchTable: "mserp_tryaipurchtableentities",
  // Vessel master — joined to ship rows via `mserp_vessel` (RecID)
  // → `mserp_vesseltable_recid` to enrich each ship-relation row
  // with a real vessel name + IMO. The fetch + ship-cache
  // enrichment lives in `fetchVesselMasterAndEnrichShipCache`.
  vesselTable: "mserp_tryvlxvesseltableentities",
  // Segment-bazlı bütçe — fetched per-selected-segment on-demand via
  // `useSegmentBudget`. Master cache retired.
  budget: "mserp_tryaiprojectbudgetlineentities",
} as const;

/* ─────────── Page ─────────── */

type TopTabKey = "projects" | "sub-projects" | "budget";
// Sub-project child tabs — same join surface as parent projects MINUS
// "lines" (sub-projects don't carry their own line catalogue; that
// belongs to the parent project). PLUS the "details" tab for the
// sub-project's own itinerary detail rows from
// `mserp_trysubprojectdetailsentities`.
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
  // Sub-project child tab — independent state from the project child
  // tab so each top-level tab remembers its own pane on switch.
  const [subChildTab, setSubChildTab] =
    React.useState<SubChildTabKey>("details");

  // Unified Advanced Filter state — same shape as Dashboard / Vessel
  // Projects. Veri Yönetimi defaults to "all projects in" (no
  // ship-plan gate, no period cull) since the page is for raw-row
  // inspection — operators expect to see the entire fetched scope by
  // default and narrow down with explicit filter chips.
  const [projectFilters, setProjectFilters] = React.useState<ProjectFilterState>(
    () => makeEmptyFilters({ includeWithoutShipPlan: true, period: "all" })
  );
  // Free-text search applied across the projects master table AND
  // the ship-plan child rows. Independent of the categorical
  // AdvancedFilter — the two compose: filter narrows rows by
  // dimension chips, search narrows by substring.
  const [searchQuery, setSearchQuery] = React.useState("");
  // Kutu canlı değeri gösterir, SÜZME ertelenmiş kopyayı okur. Bu sayfada bir
  // tuş vuruşu proje tablosunu, gemi planını ve alt proje listesini birden
  // yeniden süzüyor ve tablolar satırların tamamını basıyor (pencerelenmiş
  // değiller) — yani harf başına binlerce element yeniden kuruluyordu.
  // Aynı desen E.M Bakış çekmecesinde ve Sabit Giderler'de de var.
  const deferredSearch = React.useDeferredValue(searchQuery);
  const matchesSearch = React.useCallback(
    (row: Record<string, unknown>): boolean => {
      const q = deferredSearch.trim().toLowerCase();
      if (!q) return true;
      // Substring match on every value in the row, cast to string —
      // dates, numbers, codes, FormattedValue annotations all caught.
      // `Object.values` walks the row in one pass; rows with hundreds
      // of fields stay fast because we early-return on first hit.
      for (const value of Object.values(row)) {
        if (value == null) continue;
        if (String(value).toLowerCase().includes(q)) return true;
      }
      return false;
    },
    [deferredSearch]
  );

  // Domain Project[] (already-composed) — used to derive the allowed
  // projectNo set after applying the unified filter, then narrow the
  // raw `projects.rows` accordingly. Keeps the Dataverse Inspector's
  // raw-row display unchanged while reusing the page-agnostic filter UI.
  const { projects: allDomainProjects } = useProjects();
  // Default sort: contractdate desc (newest first)
  const [projectSort, setProjectSort] = React.useState<SortState | null>({
    field: "mserp_contractdate",
    direction: "desc",
  });
  // Selection by stable project ID — survives filter/sort/tab changes so the
  // child panels + budget filter keep working when user explores other tabs.
  // Telefonda ana liste ve detay AYNI ANDA gösterilmez. İkisi de `flex-1`
  // olduğu için her biri ekranın yarısını alıyor ve bir proje seçtikten
  // sonra detayı görmek için listenin tamamını geçmek gerekiyordu — seçim
  // yaptığını bile fark etmiyorsun. Seçim yoksa LİSTE, seçim varsa DETAY;
  // geri dönüş üstteki çubuktan. Masaüstünde ikisi yan yana kalır.
  const isMobile = useIsMobile();
  const [selectedProjId, setSelectedProjId] = React.useState<string | null>(
    null
  );
  // Same idea for Alt Projeler: clicking a row in the sub-project
  // master table filters the bottom detail panel by this ID.
  const [selectedSubProjectId, setSelectedSubProjectId] = React.useState<
    string | null
  >(null);

  // 🔒 5 entity hooks — read-only, manual trigger via "Verileri Güncelle".
  // Projects scope: dlvmode=Gemi + segment ne null. Mirrors
  // `PROJECTS_FILTER` in refreshAll.ts so the inspector and the
  // auto-refresh see the same working set.
  const projects = useEntityRows<Record<string, unknown>>({
    entitySet: ENTITY_SETS.projects,
    query: {
      $filter: PROJECTS_FILTER,
      // Only fetch the columns we display — drops mserp_isorganic and below
      // (sub-contract flags, financial dimensions, payment specs, etc.)
      $select: PROJECT_COLUMNS.join(","),
      $count: true,
    },
  });
  // $select on each child entity — only priority columns + their formatted-value
  // annotations come back. Reduces fetch payload + localStorage cache size so we
  // don't blow past the 5–10 MB browser quota (lines table alone has ~3000 rows).
  const ship = useEntityRows<Record<string, unknown>>({
    entitySet: ENTITY_SETS.ship,
    query: { $select: SHIP_COLUMNS.join(","), $count: true },
  });
  const lines = useEntityRows<Record<string, unknown>>({
    entitySet: ENTITY_SETS.lines,
    query: { $select: PROJECT_LINE_COLUMNS.join(","), $count: true },
  });
  // Alt-proje rows — read from the cache populated by the refresh
  // chain's "Alt Projeler" step (scoped to active projids). Same
  // shape as the master `projects` table, surfaced as its own top
  // tab next to "Projeler".
  const subProjects = useEntityRows<Record<string, unknown>>({
    entitySet: ENTITY_SETS.subProject,
    query: { $select: SUB_PROJECT_COLUMNS.join(","), $count: true },
  });
  // Alt-proje DETAY satırları — alt-projenin itinerary/leg
  // satırları. FK = `mserp_subprojectid`. Refresh chain reads the
  // sub-project cache, fetches matching detail rows, writes here.
  const subProjectDetails = useEntityRows<Record<string, unknown>>({
    entitySet: ENTITY_SETS.subProjectDetail,
    query: { $select: SUB_PROJECT_DETAIL_COLUMNS.join(","), $count: true },
  });
  // Resolve selected project + its segment EARLY so the budget hook
  // below can key on segment. Both lookups read from the projects cache
  // — undefined when projects haven't loaded yet (acceptable: hook
  // fires when segment becomes non-null).
  const selectedProject = React.useMemo(() => {
    if (!selectedProjId) return null;
    return (
      projects.rows.find((r) => r.mserp_projid === selectedProjId) ?? null
    );
  }, [projects.rows, selectedProjId]);
  const selectedSegment =
    (selectedProject?.["mserp_tryprojectsegment"] as string | undefined) ??
    null;

  // Per-selected-project ON-DEMAND fetches (master cache retired for
  // quota reasons). Fire when `selectedProjId` changes — pattern lifted
  // from `useProjectInvoices`. Each accepts a parent OR sub-project ID
  // transparently (the FK column carries either form on this tenant).
  const expense = useProjectEstimatedExpense(selectedProjId);
  const purchase = useProjectPurchases(selectedProjId);
  // Realised expense LINES — fetched per-selected project via a
  // three-step chain (see `useProjectExpenseLines`):
  //   0. inventdimb entity (`mserp_inventdimbientities`) filtered by
  //      `mserp_inventdimension2 eq <projectNo>` → distinct
  //      `mserp_inventdimid` keys
  //   1. distribution entity (`mserp_tryaifrtexpenselinedistlineentities`)
  //      filtered by `In(mserp_inventdimid, …)` → distinct expensenums
  //   2. expense-line entity (`mserp_tryaiexpenselineentities`)
  //      filtered by `In(mserp_expensenum, …)` → authoritative rows
  // The inventdimb + dist entities are project-scoping filters only;
  // the rows we surface here come from the expense-line entity. This
  // is also the entity dashboard calculations will read from when we
  // wire them up later.
  const actualExpense = useProjectExpenseLines(selectedProjId);
  // Customer invoice transactions — per-PROJECT server-side fetch.
  // Entity is huge tenant-wide (thousands of invoiced rows; a single
  // project can have 600+), so we filter to the selected project and
  // pull every matching invoice. No row cap — `listAll` paginates as
  // needed. Sorted by invoice date desc so the table reads newest-
  // first. Effect below auto-refetches when the user picks a different
  // project.
  const salesQuery = React.useMemo(() => {
    if (!selectedProjId) return { $top: 0 };
    // Intercompany rows excluded server-side. Financing-order rows
    // (`mserp_salesid` in cached financing set) are stripped CLIENT-SIDE
    // below — F&O virtual entities reject `not In(...)` filters with
    // a 405, so we can't push that exclusion to the server.
    return {
      $filter: `mserp_etgtryprojid eq '${selectedProjId}' and (${salesIntercompanyFilter([selectedProjId])})`,
      $select: SALES_COLUMNS.join(","),
      $orderby: "mserp_invoicedate desc",
      $count: true,
    };
  }, [selectedProjId]);
  const sales = useEntityRows<Record<string, unknown>>({
    entitySet: ENTITY_SETS.sales,
    query: salesQuery,
  });

  // Auto-fetch per-selected-project sales when the project changes.
  // (`actualExpense` uses `useProjectExpenseLines`, which has its
  // own `useEffect` keyed on projectNo — no manual refetch needed.)
  React.useEffect(() => {
    if (selectedProjId) {
      void sales.refetch();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedProjId]);

  // Diagnostic: log row counts for the on-demand per-project hooks
  // ONCE per selectedProjId change. Skipped entirely when no project
  // is selected (otherwise stale `fetchedAt` from a previous session
  // triggers a misleading "Fetch çalıştı ama 0 satır" warning on
  // initial mount). Console-only; no UI.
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
  // Segment-bazlı bütçe — ON-DEMAND. Selected project'in segmenti
  // değişince fetch (sub-project'lerde parent'tan miras alınan segment).
  // Master tenant-wide bütçe cache'i retired — `useSegmentBudget` tek
  // segment'i sorgular, küçük payload + cache slot paylaşımı.
  const budget = useSegmentBudget(selectedSegment);

  /* Excel export sheets — yalnızca "Verileri Güncelle" ile DOLAN master
   * cache'ler (projeye tıklayınca dolan on-demand sekmeler — Tahmini /
   * Gerçekleşen Gider, Satış, Satınalma, Segment Bütçesi — bilinçli
   * olarak HARİÇ). İlk sayfa Projeler; sıra bu dizinin sırasıdır.
   * Satırlar tıklama ANINDA okunur (callback), böylece butona basmadan
   * hemen önce koşan bir Güncelle'nin taze verisi iner. Filtre/arama
   * uygulanmaz — Güncelle'nin çektiği TAM veri seti dışa aktarılır. */
  // Segment kapsamı (Sefer Takibi ile aynı kural): izinli proje kümesi, süzgeç seçenekleri,
  // alt sekmeler ve Excel çıktısı hep bundan türüyor.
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
      // Display sırası — gemi-master'dan zenginleştirilen alanlar
      // (örn. mserp_vesselname) başa yakın gelsin diye $select listesi
      // yerine inspector'ın görüntü dizilimi kullanılıyor.
      {
        name: t("dm.excel.sheet.ship"),
        rows: byScope(ship.rows, "mserp_tryshipprojid"),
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

  /* Sequential refresh steps — RefreshAllButton fires these in order.
   *
   * Strategy:
   *   1. Projeler — server filter `dlvmode='Gemi' AND segment ne null`
   *      (+ optional trader narrow when env is set).
   *   2. Read fresh project IDs from the just-written cache.
   *   3. Lines / Ship / Expense — `Microsoft.Dynamics.CRM.In(...)` filter
   *      built from those IDs (~7.5KB URL, well under Dataverse limits).
   *      Reduces tenant-wide payloads (3.3K + 0.4K + 0.65K = ~4.3K rows)
   *      to only the rows actually linked to the in-scope projects.
   *   4. Tahmini Bütçe — segment-based, no project filter (1267 rows).
   *
   * Sales (invoices) intentionally OUT — fetched per selected project via
   * the effect above; can hit hundreds of rows for a single big project. */
  const refreshSteps = React.useMemo(() => {
    // Project-id IN filters get URL-encoded into ~10KB+ when we send
    // every project as one request. Some networks (proxies / CDNs in
    // front of Dataverse) reject those at HTTP 400/414 — auto-refresh
    // hit it post-login while the manual click later succeeded only
    // because the proxy state had warmed up. Solution: chunk the IN
    // list (100/batch) via the helpers from refreshAll.ts. Both the
    // post-login auto-refresh and this manual button now share the
    // same code path, so success/failure modes stay aligned.
    const readProjids = (): string[] => {
      const cached = readCache<Record<string, unknown>>(ENTITY_SETS.projects);
      return (cached?.value ?? [])
        .map((p) => p.mserp_projid as string | undefined)
        .filter((s): s is string => !!s);
    };
    // Union of parent projids + sub-projids — every "child entity by
    // project FK" step (ship, expense, purchase, sales, monthly sales)
    // must use this so the rows attached to sub-projects flow through
    // the same caches. Mirrors `readAllScopedProjids` in refreshAll.ts.
    // "Proje Satırları" + "Alt Projeler" stay on `readProjids()` (parent
    // catalogue only; sub-projects don't own their own line list).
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
            // Extra server-side filter: only sea-mode sub-projects
            // (mirrors the parent project scope).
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
          // Reads the freshly-written sub-project cache to know
          // which IDs are in scope, then fetches detail rows with
          // `IN(mserp_subprojectid, [...])`.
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
          // KAPSAMSIZ — otomatik yenilemenin (refreshAll.ts, "Gemi Planı")
          // yaptığının aynısı, ve aynı sebeple.
          //
          // Burada bir zamanlar `readAllScopedProjids()` ile bir IN filtresi
          // vardı; refreshAll onu BİLEREK terk etti çünkü bekleyen ödeme
          // uyarısı (`usePendingPayments`) bu kutuyu DOĞRUDAN okuyor ve her
          // seferi taşımak zorunda: projesi o an proje önbelleğinde olmayan
          // bekleyen bir sefer sessizce düşüyordu (sahada görüldü — kartta
          // olmayan bir PRJ sunucuda duruyordu). Filtre burada kaldığı sürece
          // "Verileri Güncelle" düğmesine basmak, doğru olan kutunun üstüne
          // eksik olanı yazıyordu.
          //
          // Fazladan gelen gemi satırı zararsız: composeProjects gemileri
          // proje kimliğiyle arıyor, karşılığı olmayan satır görülmüyor.
          // Tablo küçük (~545 satır) ve bu hâliyle 9-17 parça istek yerine
          // tek istek ediyor.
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
        // Vessel master lookup — same helper the auto-refresh chain
        // uses. Runs RIGHT AFTER Gemi Planı so the freshly-written
        // ship cache is the one we enrich. Bails gracefully if the
        // ship cache wasn't populated.
        label: "Gemi Bilgileri",
        refetch: async () => {
          const client = getDataverseClient();
          await fetchVesselMasterAndEnrichShipCache(client);
        },
      },
      {
        // Was a raw-row fetch into the master expense cache; now
        // aggregates client-side into per-(projid, expenseTypeCode)
        // entries BEFORE writing cache. Composer reads this aggregate
        // and multiplies `totalUnitUsd` by project tons to derive
        // `costEstimate` buckets. Raw expense rows (when the
        // EstimatedExpenseCard or Veri Yönetimi inspector needs them)
        // are fetched per-selected-project via
        // `useProjectEstimatedExpense`. See refreshAll.ts for the
        // mirrored auto-refresh step.
        label: "Tahmini Gider Toplamı",
        refetch: async () => {
          const client = getDataverseClient();
          const projids = readAllScopedProjids();
          // Fetch BOTH FK views (plan-detail + header) and keep whichever
          // is fuller per project — see reconcileEstimatedExpense in
          // refreshAll.ts. MUST stay in sync with that step.
          const [planRes, headerRes] = await Promise.all([
            listAllByInChunked<Record<string, unknown>>(
              client,
              ENTITY_SETS.expense,
              "mserp_tryplanprojectid",
              projids,
              { $select: EXPENSE_COLUMNS.join(","), $count: true }
            ),
            listAllByInChunked<Record<string, unknown>>(
              client,
              ENTITY_SETS.expense,
              "mserp_etgtryprojid",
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
        // Build the exclusion list of sales orders flagged
        // "Finansman" on their header so the next steps (sales
        // aggregate, monthly sales, per-project invoice fetch) can
        // chain a `not In(...)` clause and drop those invoice rows
        // server-side. Label leads with "Hariç" so the user reads
        // it as "we're EXCLUDING financing", not "we're fetching
        // financing".
        label: "Gerçekleşen Satış",
        refetch: async () => {
          const client = getDataverseClient();
          // Discovery + targeted filter via `fetchFinancingOrderIds`:
          //   1. groupby → distinct option-set codes (~5-10 row)
          //   2. eq <Finansman code> → just the financing salesids
          // No full-table pull, no client-side filter on huge payload.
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
      // "Gerçekleşen Gider" intentionally OUT of the bulk refresh.
      // Granular distribution lines per project — the tenant-wide
      // payload pushed the localStorage cache over its quota when
      // bundled with lines / ship / expense / sales / etc, causing
      // those caches to be evicted by the older "smart eviction"
      // implementation. Now fetched per-project on demand by the
      // `actualExpense` useEntityRows hook above (effect refetches
      // whenever `selectedProjId` changes).
      // NOTE: "Satınalma Faturaları" + "Tahmini Bütçe" both REMOVED
      // from the bulk refresh chain. Per-selected-project on-demand
      // hooks now handle these:
      //   - `useProjectPurchases(projectNo)` — Veri Yönetimi
      //     "Satınalma Faturaları" tab + BudgetSalesCard "Alım" side
      //   - `useSegmentBudget(segment)` — Veri Yönetimi
      //     "Tahmini Bütçe (Segment)" tab
      // Master caches retired to keep localStorage under quota once
      // sub-project union scope started multiplying cache size.
      {
        // Proje başına gerçekleşen satış / alım. Toplu yenilemeyle AYNI
        // fonksiyon (`fetchRealizedAggregate`): intercompany, finansman ve
        // grup içi transferin işaretsiz yarısı orada düşer.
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
        // Segment × month budget for the E.M Bakış realized-vs-projected
        // table. MUST stay in sync with refreshAll.ts. Small entity
        // pulled raw + folded to per-(segment, month) net P&L.
        label: "Bütçe Toplamları",
        refetch: async () => {
          const client = getDataverseClient();
          const result = await client.listAll<Record<string, unknown>>(
            "mserp_tryaiprojectbudgetlineentities",
            { $select: BUDGET_COLUMNS.join(","), $count: true }
          );
          writeCache(SEGMENT_BUDGET_BY_MONTH_CACHE, {
            fetchedAt: new Date().toISOString(),
            value: aggregateSegmentBudgetByMonth(result.value),
          });
        },
      },
      // NOTE: "Proje × Ay Satış" REMOVED — see refreshAll.ts for
      // rationale. Cache was never read by any consumer; step took
      // 60-90s after sub-project elevation. If we ever need monthly
      // trends, add a server-side groupby aggregate instead of pulling
      // raw rows.
      // NOTE: "Gerçekleşen Gider Toplamları" intentionally OUT of the
      // bulk refresh — see refreshAll.ts for rationale. P&L Cost page
      // lazy-loads it on mount.
    ];
  }, [projects.refetch]);

  // Apply unified filter (period + categorical) on the domain Project
  // list, derive the allowed projectNo set, then narrow the raw rows
  // by `mserp_projid` membership. Sort at the end.
  const allowedProjectNos = React.useMemo(() => {
    const filtered = applyProjectFilter(domainProjects, projectFilters);
    return new Set(filtered.map((p) => p.projectNo));
  }, [domainProjects, projectFilters]);

  // Inspector-specific projid allow-list: extends `allowedProjectNos`
  // (composer-elevated set — sub-project IDs when a parent was hidden)
  // with the PARENT projids of any sub-project that passed the filter.
  //
  // Why: Vessel Projects + Dashboard work with the composer's elevated
  // shape (parent hidden, voyage-leg sub-projects shown). Veri Yönetimi
  // is a raw-row inspector — the user expects to see the parent row in
  // the projects table even if it has elevated sub-projects. Without
  // this widening, `projects.rows.filter(r => allowedProjectNos.has(r.mserp_projid))`
  // silently drops every parent of an elevated sub-project (e.g.
  // ORGANIK01 is in the projects cache but composer elevated its
  // sub-projects to first-class entries, so `mserp_projid="ORGANIK01"`
  // isn't in `allowedProjectNos`).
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

  // `selectedProject` + `selectedSegment` lifted to the data-fetching
  // section above so the budget on-demand hook can key on segment.
  // This block remains for `selectedVisibleIndex` only (depends on
  // `visibleProjects` which is declared just before this).
  const selectedVisibleIndex = React.useMemo(() => {
    if (!selectedProjId) return null;
    const i = visibleProjects.findIndex(
      (r) => r.mserp_projid === selectedProjId
    );
    return i >= 0 ? i : null;
  }, [visibleProjects, selectedProjId]);

  /* Filter children to selected project. */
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
        (r) => r["mserp_tryshipprojid"] === selectedProjId
      );
      // Search applies to the ship-plan child too — user explicitly
      // asked for projects + gemi planı text search in one pass.
      if (deferredSearch.trim()) rows = rows.filter(matchesSearch);
      return rows;
    },
    [ship.rows, selectedProjId, deferredSearch, matchesSearch]
  );
  /**
   * Masraf KODUNUN yanına adını getirir — sağ paneldeki `ExpenseComparisonSheet`
   * ve `BudgetSalesCard` ile aynı kaynak (`mserp_paxexpensesetupentities`).
   *
   * Şirket boş geçilir: proje başlığı şirket taşımıyor ve arama zaten
   * şirketle bulamazsa yalnızca koda düşüyor. Ad bulunamazsa kolon BOŞ kalır,
   * kodu tekrar yazmaz — kod zaten yanındaki kolonda.
   *
   * Dönüş değeri kullanılmıyor: arama bitince kanca kendi durumunu değiştirip
   * bileşeni yeniden çizdiriyor ve etiketler kendiliğinden tazeleniyor.
   */
  const expenseCodeList = React.useMemo(
    () =>
      [...new Set(
        (expense.rows ?? []).map((r) => String(r["mserp_tryexpensetype"] ?? "").trim()),
      )].filter(Boolean),
    [expense.rows],
  );
  const expenseNamesVersion = useExpenseNames("", expenseCodeList);

  const childExpense = React.useMemo(
    () =>
      // FAZLADAN SÜZGEÇ YOK. `useProjectEstimatedExpense` satırları zaten
      // projeye göre süzüyor ve İKİ FK'ya birden bakıyor: bu tabloda proje
      // bağlantısı ya `mserp_etgtryprojid` (başlık satırı) ya da
      // `mserp_tryplanprojectid` (plan detay satırı) alanında durur ve bir
      // satır ikisinden yalnızca birini taşır.
      //
      // Burada yalnızca `mserp_etgtryprojid`'e bakan İKİNCİ bir süzgeç vardı
      // ve plan satırlarını atıyordu. Ölçüldü (2026-08-20, alanın tamamı):
      // 10.971 satırın 9.864'ü (%89) yalnızca plan alanını taşıyor, yani
      // sekme çoğu projede BOŞ geliyordu — veri dururken. Örnek:
      // PRJ000002710'un üç satırının üçünde de header alanı boş.
      //
      // Kuralı iki yerde tutmak hatanın kaynağıydı; artık tek yerde.
      // Kardeş sekme (Gerçekleşen Gider) aynı gerekçeyle zaten süzgeçsiz.
      selectedProjId ? expense.rows : [],
    [expense.rows, selectedProjId]
  );

  /** Satırlara masraf ADINI ekler; kod bulunamazsa alan boş kalır. */
  const childExpenseNamed = React.useMemo(
    () =>
      childExpense.map((r) => {
        // Sürüm burada OKUNUYOR, yalnızca bağımlılık listesinde durmuyor:
        // `expenseLabel` modül önbelleğinden okuyor ve o önbellek arama
        // bitince doluyor. Sürüm olmadan bu türetme ilk (boş) sonuçta
        // donar ve adlar hiç görünmezdi.
        void expenseNamesVersion;
        const code = String(r["mserp_tryexpensetype"] ?? "").trim();
        const label = code ? expenseLabel("", code) : "";
        return { ...r, mserp_expensename: label === code ? "" : label };
      }),
    [childExpense, expenseNamesVersion],
  );
  // Expense-line rows are already server-side scoped to the
  // selected project (via the three-step chain in
  // `useProjectExpenseLines` — inventdimb → dist → expense-line),
  // so no client-side filter is needed — a redundant filter on
  // `mserp_etgtryprojid` would always return 0 rows because the
  // expense-line entity doesn't carry that FK.
  const childActualExpense = actualExpense.rows;
  // Realised purchase rows for the selected project — FK is the
  // flattened parent-table column `mserp_purchtable_etgtryprojid`.
  const childPurchase = React.useMemo(
    () =>
      selectedProjId
        ? purchase.rows.filter(
            (r) => r["mserp_purchtable_etgtryprojid"] === selectedProjId
          )
        : [],
    [purchase.rows, selectedProjId]
  );
  // Sales rows for the selected project — joined via mserp_etgtryprojid
  // (custom TYRO field on the sales line carrying the project ID).
  // Financing-order rows (mserp_salesid in cached financing set) are
  // stripped here CLIENT-SIDE because F&O rejects `not In(...)` filters
  // server-side. Set is rebuilt on every memo run; cheap (~300 IDs).
  const childSales = React.useMemo(() => {
    if (!selectedProjId) return [];
    const projectRows = sales.rows.filter(
      (r) => r["mserp_etgtryprojid"] === selectedProjId
    );
    const financingSet = getFinancingSalesIdSet();
    return financingSet.size > 0
      ? projectRows.filter(
          (r) => !financingSet.has(String(r["mserp_salesid"] ?? ""))
        )
      : projectRows;
  }, [sales.rows, selectedProjId]);

  // Alt-proje rows narrowed to the visible (advanced-filtered)
  // projects so the "Alt Projeler" tab respects the same chip
  // selection the "Projeler" tab uses. Search query also applies
  // — substring match across every field via `matchesSearch`.
  //
  // Filter on `allowedParentProjectNos` (which carries raw parent
  // projids) instead of `allowedProjectNos` (composer-elevated set).
  // Same reason as `visibleProjects` above: a parent like ORGANIK01
  // sits in the projects cache but composer hid it behind its elevated
  // sub-projects. Sub-project rows' FK is `mserp_projid` (the parent),
  // so we need the parent's projid in the allow set for them to pass.
  const scopedSubProjects = React.useMemo(() => {
    let rows = subProjects.rows.filter((r) =>
      allowedParentProjectNos.has(String(r["mserp_projid"] ?? ""))
    );
    if (deferredSearch.trim()) rows = rows.filter(matchesSearch);
    return rows;
  }, [subProjects.rows, allowedParentProjectNos, deferredSearch, matchesSearch]);

  // Alt-proje detay satırları — selected sub-project'e göre
  // filtrelenir. Hiç seçim yoksa empty döner (kullanıcı üstten
  // bir alt-proje seçmeli — same pattern as Projeler child tabs).
  const childSubProjectDetails = React.useMemo(() => {
    if (!selectedSubProjectId) return [];
    return subProjectDetails.rows.filter(
      (r) => r["mserp_subprojectid"] === selectedSubProjectId
    );
  }, [subProjectDetails.rows, selectedSubProjectId]);

  // Index of the selected sub-project row inside scopedSubProjects
  // (for the master table's `selectedIndex` highlight prop).
  const selectedSubProjectIndex = React.useMemo(() => {
    if (!selectedSubProjectId) return undefined;
    const idx = scopedSubProjects.findIndex(
      (r) => r["mserp_subprojectid"] === selectedSubProjectId
    );
    return idx >= 0 ? idx : undefined;
  }, [scopedSubProjects, selectedSubProjectId]);

  // Budget rows filtered to selected project's segment (when applicable).
  // Computed at page level so the tab badge can show the filtered count.
  const filteredBudgetRows = React.useMemo(() => {
    if (!selectedProjId || !selectedSegment || selectedSegment.length === 0) {
      return budget.rows;
    }
    return budget.rows.filter((r) => r.mserp_segment === selectedSegment);
  }, [budget.rows, selectedProjId, selectedSegment]);

  // Top tabs — counts reflect active filter (visible projects +
  // filtered budget + scoped sub-projects).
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

  // Alt panelin kaynakları. Proje seçilince istek atan kancalarda "henüz
  // sorulmadı" da beklemedir: o an 0 yazmak "satır yok" demek olurdu.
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

  // Sub-project child tabs — mirrors `childTabs` minus "lines" (sub-
  // projects don't own a line catalogue) and with "details" added at
  // the front for the sub-project's own itinerary rows.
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
                  // Set BOTH selection slots to the sub-project ID:
                  //  • `selectedSubProjectId` drives the master-table
                  //    highlight + the "Alt Proje Satırları" tab
                  //    (filtered by `mserp_subprojectid` FK).
                  //  • `selectedProjId` reuses the existing per-project
                  //    hooks (`sales`, `actualExpense`) and the cached
                  //    child filters (childShip / childExpense /
                  //    childPurchase) which all join through FKs that
                  //    accept either a parent projid OR a sub-projid
                  //    transparently — the F&O custom layer writes both
                  //    forms into the same FK columns.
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
            {/* Child panel — full tab strip matching Projeler MINUS
                "lines" (sub-projects don't own a line catalogue) PLUS
                "details" (alt-proje detay satırları). Every other tab
                reads through the same per-project hooks + cached
                memoized filters; the `selectedSubProjectId` value also
                lands in `selectedProjId` (see the row-click handler
                above) so the existing FKs (`mserp_tryshipprojid`,
                `mserp_etgtryprojid`, `mserp_purchtable_etgtryprojid`)
                resolve transparently. */}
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
                    "mserp_tryexpensetype",
                    "mserp_expensename",
                    ...EXPENSE_COLUMNS.filter((c) => c !== "mserp_tryexpensetype"),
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
        {/* ── Üst çubuk — İKİ KAT.
            Hepsi tek satırdayken sekme şeridi `flex-1 min-w-0` ile eziliyor,
            kendi `overflow-x-auto`suna düşüyor ve son sekme ("Bütçe") arama
            kutusunun altında tamamen kayboluyordu. Kat 1 sekmeler + eylemler,
            kat 2 süzgeçler — Sabit Giderler'deki aynı ayrım. ── */}
        <GlassPanel tone="default" className="flex shrink-0 flex-col rounded-2xl">
          <div className="order-2 flex flex-wrap items-center gap-3 px-4 pb-2.5 pt-3 sm:order-1">
            <div className="min-w-0 flex-1">
              <TabStrip
                tabs={topTabs}
                activeKey={topTab}
                onChange={(k) => setTopTab(k as TopTabKey)}
              />
            </div>
            {/* Masaüstünde eylemler sekmelerin yanında. Telefonda ise
                aşağıdaki süzgeç satırına iner: üst satır artık tam genişlikte
                bir veri kümesi seçicisi ve yanına iki düğme daha sıkıştırmak
                onu kırpardı. */}
            <div className="hidden shrink-0 items-center gap-1.5 sm:flex">
              <ExcelExportButton variant="quiet" sheets={buildExcelSheets} />
              <RefreshAllButton steps={refreshSteps} />
            </div>
          </div>
          {/* Mobilde bu satır ÜSTTE (`order-1`): arama, süzgeç, Excel ve
              Yenile birlikte; veri kümesi seçicisi altlarına iner. Masaüstünde
              sıra eskisi gibi — orada sekme şeridi başta durur. */}
          <div className="order-1 flex flex-nowrap items-center gap-2 px-3 py-2.5 sm:order-2 sm:border-t sm:border-foreground/[0.06] sm:flex-wrap">
            {/* Telefonda arama, süzgeç, Excel ve Yenile AYNI satırda —
                dördü de ikon boyunda ve 390px'e sığıyorlar. */}
            <div className="order-last flex shrink-0 items-center gap-1 sm:hidden">
              <ExcelExportButton variant="quiet" sheets={buildExcelSheets} />
              <RefreshAllButton steps={refreshSteps} />
            </div>
            {/* Search + filter every tab — both inputs feed shared state
                (`searchQuery`, `projectFilters`) that downstream memos
                consume per-tab:
                  - "Projeler"   → projects.rows  (via visibleProjects)
                  - "Alt Projeler" → subProjects.rows (via scopedSubProjects)
                  - "Tahmini Bütçe (Segment)" → budget.rows filtered by the
                    selected project's segment (passes search through
                    `matchesSearch` if applied).
                Counts surface differently per tab so the AdvancedFilter
                badge mirrors what the user is looking at. */}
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

        {/* ── Top body: master table ── */}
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
            {/* Search + Advanced Filter live in the Dataverse Inspector header
             *  now (alongside Güncelle), so no toolbar row needed here. */}
            {/* All-columns sortable table — horizontal scroll for wide schemas.
             *  Compact height so bottom child panel gets more breathing room. */}
            <EntityRowsTable
              rows={visibleProjects}
                columnOrderId="projects"
              // Explicit columns (not just priority) — only these are shown.
              // mserp_isorganic and everything after is hidden + not fetched.
              columns={[...PROJECT_COLUMNS]}
              // Telefondaki kartın sağında proje GRUBU değil SEGMENT yazar
              // (istek üzerine): kartı tararken aranan ayrım segmenttir,
              // grup masaüstü kolonunda ve detayda duruyor.
              mobileSummaryColumns={[
                "mserp_projid",
                "mserp_projname",
                "mserp_tryprojectsegment",
              ]}
              onRowClick={(row) => {
                const id = row.mserp_projid as string | undefined;
                // Toggle off if clicking the already-selected row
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
