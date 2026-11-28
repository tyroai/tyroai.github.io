import { getDataverseClient, type DataverseClient } from "@/freight/lib/dataverse";
import { fetchLiveFxRates } from "@/freight/lib/finance/fetchFxRates";
import { setLiveFxRates, FX_CACHE_KEY } from "@/freight/lib/finance/fxRates";
import type { ODataQuery } from "@/freight/lib/dataverse/odata";
import {
  readCache,
  writeCache,
  clearCache,
} from "@/freight/lib/storage/entityCache";
import {
  PROJECT_COLUMNS,
  PROJECT_LINE_COLUMNS,
  SUB_PROJECT_COLUMNS,
  SUB_PROJECT_DETAIL_COLUMNS,
  SHIP_COLUMNS,
  EXPENSE_COLUMNS,
  // PURCHASE_COLUMNS + ACTUAL_EXPENSE_COLUMNS intentionally not imported
  // — both are fetched per-selected-project on-demand from
  // `useProjectPurchases` / `useProjectExpenseLines`. BUDGET_COLUMNS IS
  // imported: the budget entity is small (~1.3k rows) and the E.M Bakış
  // realized-vs-projected table needs a tenant-wide segment×month budget
  // rollup, so it now rides the bulk refresh (aggregated, not raw rows).
  BUDGET_COLUMNS,
  VESSEL_TABLE_COLUMNS,
} from "@/freight/lib/dataverse/columnOrder";
import {
  SEGMENT_BUDGET_BY_MONTH_CACHE,
  aggregateSegmentBudgetByMonth,
} from "@/freight/lib/dataverse/segmentBudget";
import {
  IC_FLAGGED_FILTER,
  PURCHASE_IC_FILTER, PURCHASE_SIDE,
  SALES_SIDE,
  flaggedOrderKeys,
  internalHalfOrderIds,
  rollUpByProject,
  type InvoiceSide,
} from "@/freight/lib/dataverse/intercompanyPairs";
import { FINANCING_ORDER_EXCEPTIONS, fetchFinancingOrderIds } from "@/freight/lib/dataverse/financingOrders";

/**
 * Standalone Dataverse refresh — fetches the 6 cached entity sets +
 * the 2 sales aggregates and writes each result to localStorage.
 *
 * Mirrors the `refreshSteps` logic inside `DataManagementPage` but
 * without depending on the per-entity `useEntityRows` hooks, so it
 * can be invoked from anywhere (e.g. the post-login auto-refresh
 * mounted in `AppShell`).
 *
 * Each successful `writeCache` dispatches the `tyro:cache-updated`
 * event, which `useRealProjects.useCacheFingerprint` listens for —
 * so views currently on screen (Dashboard, Vessel Projects) re-derive
 * automatically once the relevant slot lands.
 *
 * 🔒 READ-ONLY — only GET via `client.list` / `client.listAll`.
 */

/** Projid-specific exceptions: projects we ALWAYS include even when
 *  they fail the default scope (e.g. internal projects whose
 *  delivery mode isn't "Gemi" but still need P&L visibility).
 *  Extend this list to whitelist additional project IDs. Typed as
 *  `readonly string[]` (not `as const`) so the empty-check below
 *  remains valid when the list shrinks back to zero. */
export const PROJECT_ID_EXCEPTIONS: readonly string[] = ["ORGANIK01"];

/** Desk this app pulls for. Only projects whose LEAD trader
 *  (`mserp_maintraderid`) is this one are mirrored — `mserp_traderid`, the
 *  individual trader on the row, is deliberately not part of the test: a
 *  project belongs to the desk its main trader owns, whoever executes it. */
export const MAIN_TRADER_ID = "TRD-FTB";

/** Segments that LEFT this desk, and the date the exit took effect.
 *
 *  The rule is DATED, not wholesale. Until its effective date the segment
 *  genuinely was part of this book, so earlier projects stay in scope and the
 *  historical Power BI snapshots keep it — rewriting those would contradict
 *  P&L reports already circulated.
 *
 *  Arasa-Trabzon (Black Sea cabotage) left Emerging Markets with FY 26-27; the
 *  financial year starts in July, hence 2026-07-01. Measured 2026-09-01: of
 *  the 67 Arasa projects whose main trader is TRD-FTB, 24 sit in FY 24-25, 43
 *  in FY 25-26 and NONE in FY 26-27 — so nothing drops today. The rule is a
 *  forward guard: `mserp_maintraderid` still reads TRD-FTB on these rows (the
 *  executing trader is mostly TRD-ODI), so a new Arasa project dated 26-07-01
 *  or later would otherwise walk straight back into the mirror.
 *
 *  Kept in lock-step with `tyro-project-mcp/src/tyro_mcp/services/scope.py`
 *  (`SEGMENT_EXITS`) and with `SEGMENT_EXIT_FY` in both build-powerbi-pl
 *  scripts. Emptying this map is the only edit needed if a segment returns. */
export const SEGMENT_EXITS: Readonly<Record<string, string>> = {
  "Arasa-Trabzon": "2026-07-01",
};

/** `not (segment eq X and period ge T)` — the shape matters.
 *
 *  Measured against live Dataverse: the equivalent three-branch
 *  `(segment ne X or period lt T or (period eq null and contractDate lt T))`
 *  parses on its own but 400s as soon as another clause is ANDed on, which
 *  every scoped query does. `not (A and B)` survives.
 *
 *  It also gets NULL right: `period ge T` is false when the field is empty, so
 *  the inner AND is false and `not` keeps the row. The `or … lt T` shape would
 *  have dropped it — a project must not fall out of scope because a date field
 *  was left blank. */
function segmentExitClause(seg: string, effective: string): string {
  return `not (mserp_tryprojectsegment eq '${seg}' and mserp_executionperiod ge ${effective}T00:00:00Z)`;
}

/** Server-side filter for the Projects header fetch.
 *
 *  Two conditions, and the trader one is absolute: a project must be owned by
 *  `MAIN_TRADER_ID`, AND have either a non-empty segment or an id in
 *  `PROJECT_ID_EXCEPTIONS`. The previous `mserp_dlvmode eq 'Gemi'`
 *  delivery-mode restriction was removed so Karayolu / Konteyner projects with
 *  a segment also flow in.
 *
 *  The exception list bypasses the SEGMENT rule only. It briefly sat outside
 *  the trader test too, and that one project was enough to put a second desk
 *  in the Ana Trader filter of a mirror that was supposed to hold one — which
 *  is the whole point of narrowing the pull. Forcing a named project past a
 *  data-quality rule is a different thing from pulling another desk's book.
 *
 *  Everything downstream inherits this scope: sub-projects are fetched by the
 *  parent ids in this cache (readProjids), and every child entity by the union
 *  of those and their sub-projects (readAllScopedProjids). Narrowing here
 *  narrows the whole mirror.
 *
 *  Single source of truth for the auto-refresh chain, the Veri Yönetimi
 *  inspector tab, and the entity-config inspector default. Exported so all
 *  three consumers stay in lock-step. */
export const PROJECTS_FILTER = (() => {
  const trader = `mserp_maintraderid eq '${MAIN_TRADER_ID}'`;
  const segment = "mserp_tryprojectsegment ne null";
  const orChain = PROJECT_ID_EXCEPTIONS.map(
    (id) => `mserp_projid eq '${id}'`
  ).join(" or ");
  // Parentheses are load-bearing: `A or B and C` binds as `A or (B and C)` in
  // OData, which would let an exception in without the trader test.
  const base =
    PROJECT_ID_EXCEPTIONS.length === 0
      ? `${segment} and ${trader}`
      : `(${segment} or ${orChain}) and ${trader}`;
  // ANDed outermost so it applies to the exception ids too.
  return Object.entries(SEGMENT_EXITS)
    .sort(([a], [b]) => a.localeCompare(b))
    .reduce(
      (acc, [seg, effective]) => `${acc} and ${segmentExitClause(seg, effective)}`,
      base
    );
})();

/** Human-readable summary of the active project scope — surfaced in
 *  the RefreshAllButton tooltip so users know exactly which slice of
 *  F&O they're pulling. */
export function describeProjectFilter(): string {
  const lines = [
    `• Ana trader (mserp_maintraderid) = ${MAIN_TRADER_ID} — istisnasız`,
    "• Segment (mserp_tryprojectsegment) dolu (boş olmayan)",
  ];
  if (PROJECT_ID_EXCEPTIONS.length > 0) {
    lines.push(
      `• Segment istisnası: ${PROJECT_ID_EXCEPTIONS.join(", ")} (yine de ${MAIN_TRADER_ID} olmalı)`
    );
  }
  for (const [seg, effective] of Object.entries(SEGMENT_EXITS)) {
    lines.push(
      `• ${seg}: ${effective} ve sonrası hariç — segment bu tarihte masadan ayrıldı (öncesi kapsamda)`
    );
  }
  return lines.join("\n");
}

export const ENTITY_SETS = {
  projects: "mserp_etgtryprojecttableentities",
  /** Alt-proje tablosu — projeleri sefer/dönem bazlı leg'lere bölen
   *  alt satırlar. FK = `mserp_projid` (parent project header).
   *  Tipik kullanım: PRJ000001368 → satır 1, 2, 3 (her ayın yükü). */
  subProject: "mserp_trysubprojectentities",
  /** Alt-proje detay satırları — her alt-projenin itinerary'sini
   *  tutan en aşağıdaki seviye. FK = `mserp_subprojectid` (parent
   *  alt-proje). Tipik kullanım: TYRO HASAT-4 → satır 1, 2, 3 (her
   *  durağın taşıma kaydı). */
  subProjectDetail: "mserp_trysubprojectdetailsentities",
  ship: "mserp_tryaiprojectshiprelationentities",
  lines: "mserp_tryaiprojectlineentities",
  expense: "mserp_tryaiotherexpenseentities",
  /** Realised expense distribution — what actually got booked against
   *  each project (vs. `expense` which is the upfront estimate). FK is
   *  `mserp_etgtryprojid`, same as the estimate table. */
  actualExpense: "mserp_tryaifrtexpenselinedistlineentities",
  /** Realised project purchases — vendor invoice transactions linked
   *  via the parent purchase table's project field
   *  `mserp_purchtable_etgtryprojid`. Counterpart of the customer-side
   *  sales `mserp_tryaicustinvoicetransentities`. */
  purchase: "mserp_tryaivendinvoicetransentities",
  /** Sales order header — joined to invoice trans rows on
   *  `mserp_salesid`. Read once tenant-wide so we can identify which
   *  sales orders are `mserp_etgordertype === 'Finansman'` and
   *  exclude their invoice rows from realised-sales math. */
  salesTable: "mserp_tryaisalestableentities",
  /** Purchase order header — joined to vendor-invoice trans rows on
   *  `mserp_purchid`. Same role as `salesTable` for the buy side. */
  purchTable: "mserp_tryaipurchtableentities",
  /** Vessel master table — looked up by `mserp_vesseltable_recid`
   *  to enrich each ship-relation row with its real
   *  `mserp_vesselname` + `mserp_imonumber`. The ship entity itself
   *  carries only the numeric `mserp_vessel` RecID. */
  vesselTable: "mserp_tryvlxvesseltableentities",
} as const;

/** Synthetic localStorage cache keys carrying the lists of sales /
 *  purchase order IDs flagged as `mserp_etgordertype === 'Finansman'`
 *  on their respective header tables. NOT real Dataverse entity sets
 *  — `writeCache` accepts any string key, and using a recognisable
 *  `tyro:dv:financing*` prefix keeps the inspector + DevTools view
 *  consistent. Consumers read these to filter realised invoice rows
 *  client-side or to chain a server-side `not In(...)` clause. */
export const FINANCING_SALES_IDS_CACHE = "financingSalesIds";
export const FINANCING_PURCH_IDS_CACHE = "financingPurchIds";

/** Synthetic cache key for the tenant-wide realised-expense rollup
 *  the P&L Cost report reads. NOT a real Dataverse entity set —
 *  populated by `fetchActualExpenseRollupForAllProjects` in the
 *  refresh chain. Format: `ActualExpenseRollupRow[]`. */
// NOTE: the `v2` suffix is a CACHE-BUST version tag. Bump it whenever the
// rollup MATH changes (exclusion codes, sign model, ExpenseNum filter, …)
// so the previously-cached rows are ignored on the next load and the E.M
// page auto-recomputes with the new logic — instead of the user having to
// hit "Yenile" manually. (v2 = the TMESMSN000216-family ExpenseNum
// exclusion; PRJ000002060 realised P&L −369k → +611k.)
export const ACTUAL_EXPENSE_ROLLUP_CACHE = "actualExpenseRollup_v2";

/** Synthetic cache key for the per-(projid, expenseType) aggregated
 *  estimated expense. Replaces the old `mserp_tryaiotherexpenseentities`
 *  raw-row master cache — that table grew large enough (with sub-project
 *  union scope) to threaten localStorage quota.
 *
 *  Format: `EstimatedExpenseAggregateRow[]` — one entry per
 *  (projectNo, expenseTypeCode) pair, carrying the F&O FormattedValue
 *  label for client-side bucketing + the summed unit-USD-per-ton.
 *  Composer multiplies by project tons (from vesselPlan) to derive
 *  bucket totals (Freight / Insurance / Duties / Other).
 *
 *  When raw expense rows are needed (EstimatedExpenseCard line list,
 *  Veri Yönetimi "Tahmini Gider" tab), they're fetched on-demand per
 *  selected project via `useProjectEstimatedExpense`. */
export const ESTIMATED_EXPENSE_AGGREGATE_CACHE =
  "estimatedExpenseAggregateByProject";

export interface EstimatedExpenseAggregateRow {
  projectNo: string;
  /** F&O `mserp_tryexpensetype` numeric code as text. Carried for
   *  inspector / debugging — bucketing reads `expenseTypeLabel`. */
  expenseTypeCode: string;
  /** FormattedValue (e.g. "Navlun", "Sigorta", "Customs", "OPEX").
   *  Empty string when Dataverse didn't return an FV (rare). */
  expenseTypeLabel: string;
  /** Σ `mserp_expamountusdd` over the rows of this group. Per-ton USD;
   *  composer multiplies by project tons to get bucket totalUsd. */
  totalUnitUsd: number;
  /** Source row count — diagnostic only. */
  rowCount: number;
}

/**
 * Reconcile the two estimate FK views into one per-(projectNo, expenseType)
 * aggregate. Estimate rows land on EITHER `mserp_tryplanprojectid` (plan
 * detail) OR `mserp_etgtryprojid` (header) — mutually exclusive per row,
 * and neither view is universally complete. Per project we keep whichever
 * view has the HIGHER unit-total (the fuller estimate); ties keep plan.
 *
 * Verified across segments: Eritrea/Iran payment → header (matches Power
 * BI, adds Broker/Banka komisyonu); ORGANIK01 → plan (header empty);
 * PRJ000002632 → plan (5.5 > header 4.0); Iraq → identical. Shared by the
 * bulk refresh, the Veri Yönetimi refresh, and `useProjectEstimatedExpense`
 * so all three agree.
 */
export function reconcileEstimatedExpense(
  planRows: Record<string, unknown>[],
  headerRows: Record<string, unknown>[]
): EstimatedExpenseAggregateRow[] {
  interface PerType {
    expenseTypeCode: string;
    expenseTypeLabel: string;
    totalUnitUsd: number;
    rowCount: number;
  }
  interface Agg {
    total: number;
    types: Map<string, PerType>;
  }
  const build = (
    rows: Record<string, unknown>[],
    fk: string
  ): Map<string, Agg> => {
    const m = new Map<string, Agg>();
    for (const row of rows) {
      const projectNo = String(row[fk] ?? "").trim();
      if (!projectNo) continue;
      const code = String(row.mserp_tryexpensetype ?? "").trim();
      const label = String(
        row["mserp_tryexpensetype@OData.Community.Display.V1.FormattedValue"] ??
          code ??
          ""
      ).trim();
      const unit = Number(row.mserp_expamountusdd);
      if (!Number.isFinite(unit)) continue;
      let entry = m.get(projectNo);
      if (!entry) {
        entry = { total: 0, types: new Map() };
        m.set(projectNo, entry);
      }
      entry.total += unit;
      const t = entry.types.get(code);
      if (t) {
        t.totalUnitUsd += unit;
        t.rowCount += 1;
      } else {
        entry.types.set(code, {
          expenseTypeCode: code,
          expenseTypeLabel: label,
          totalUnitUsd: unit,
          rowCount: 1,
        });
      }
    }
    return m;
  };
  const planMap = build(planRows, "mserp_tryplanprojectid");
  const headerMap = build(headerRows, "mserp_etgtryprojid");
  const out: EstimatedExpenseAggregateRow[] = [];
  const allProjids = new Set<string>([
    ...planMap.keys(),
    ...headerMap.keys(),
  ]);
  for (const projectNo of allProjids) {
    const plan = planMap.get(projectNo);
    const header = headerMap.get(projectNo);
    // Header strictly greater → header (fuller; = PBI for EM). Otherwise
    // plan — covers organic (header empty), 2632 (plan fuller) and ties.
    const chosen =
      (header?.total ?? 0) > (plan?.total ?? 0) ? header : plan;
    if (!chosen) continue;
    for (const t of chosen.types.values()) {
      out.push({
        projectNo,
        expenseTypeCode: t.expenseTypeCode,
        expenseTypeLabel: t.expenseTypeLabel,
        totalUnitUsd: t.totalUnitUsd,
        rowCount: t.rowCount,
      });
    }
  }
  return out;
}

export interface RefreshProgress {
  /** 1-based step index. */
  step: number;
  totalSteps: number;
  label: string;
}

export interface RefreshResult {
  ok: boolean;
  /** Step labels that completed successfully. */
  completedSteps: string[];
  /** Label of the step that failed (when `ok=false`). */
  failedStep?: string;
  /** Network or parse error message surfaced to the user. */
  errorMessage?: string;
  /** Wall-clock duration in milliseconds. */
  durationMs: number;
  /** Project header rows fetched in the first step — surfaced to the
   *  toast so the user sees "437 proje senkronlandı". `undefined`
   *  when the projects step never ran (very first failure). */
  projectCount?: number;
}

/* ─────────── Vessel master enrichment ─────────── */

/**
 * Fetch the vessel-master entity tenant-wide AND enrich the cached
 * ship-relation rows with the looked-up `mserp_vesselname` +
 * `mserp_imonumber`. The vessel-master table is small (one row per
 * chartered vessel, ~hundreds), so a single tenant-wide list is
 * cheaper than per-row lookups during compose.
 *
 * Join key: ship row's `mserp_vessel` (numeric RecID) ===
 *           vessel master's `mserp_vesseltable_recid` (numeric RecID).
 *
 * After enrichment, the ship cache rows carry the friendly fields
 * directly — composer reads them as plain row keys and the Veri
 * Yönetimi inspector renders them via `SHIP_DISPLAY_COLUMNS`. Both
 * the post-login auto-refresh and the manual "Verileri Güncelle"
 * chain call this helper so the two paths stay aligned.
 */
export async function fetchVesselMasterAndEnrichShipCache(
  client: DataverseClient
): Promise<{ vesselCount: number; enrichedShipCount: number }> {
  // Fetch vessel master (tenant-wide, locked to 3 columns).
  const masterResult = await client.listAll<Record<string, unknown>>(
    ENTITY_SETS.vesselTable,
    {
      $select: VESSEL_TABLE_COLUMNS.join(","),
      $count: true,
    }
  );
  // Cache the master so the inspector can show it later if we add
  // a tab for it; also makes the data inspectable via DevTools.
  writeCache(ENTITY_SETS.vesselTable, {
    fetchedAt: new Date().toISOString(),
    value: masterResult.value,
    totalCount: masterResult.totalCount,
  });

  // Build recid → {vesselname, imonumber} index. Numeric RecIDs.
  const byRecid = new Map<
    number,
    { vesselname: string; imonumber: string }
  >();
  for (const v of masterResult.value) {
    const recid = Number(v["mserp_vesseltable_recid"]);
    if (!Number.isFinite(recid)) continue;
    byRecid.set(recid, {
      vesselname: String(v["mserp_vesselname"] ?? "").trim(),
      imonumber: String(v["mserp_imonumber"] ?? "").trim(),
    });
  }

  // Enrich the ship cache in place. If the cache hasn't been
  // populated yet (Gemi Planı step skipped or failed), bail —
  // there's nothing to enrich.
  const shipCache = readCache<Record<string, unknown>>(ENTITY_SETS.ship);
  if (!shipCache) {
    return { vesselCount: byRecid.size, enrichedShipCount: 0 };
  }
  let enrichedCount = 0;
  const enrichedRows = shipCache.value.map((r) => {
    const vesselRecid = Number(r["mserp_vessel"]);
    if (!Number.isFinite(vesselRecid)) return r;
    const match = byRecid.get(vesselRecid);
    if (!match) return r;
    enrichedCount++;
    return {
      ...r,
      mserp_vesselname: match.vesselname,
      mserp_imonumber: match.imonumber,
    };
  });
  writeCache(ENTITY_SETS.ship, {
    fetchedAt: shipCache.fetchedAt,
    value: enrichedRows,
    totalCount: shipCache.totalCount,
  });
  return { vesselCount: byRecid.size, enrichedShipCount: enrichedCount };
}

/* ─────────── Filter helpers ─────────── */

/**
 * OData filter clause that excludes intercompany invoice rows from
 * sales + purchase fetches. We never want intercompany trans rows in
 * the inspector or the calculations — they're internal transfers,
 * not realised customer/vendor activity. Single source of truth so
 * the same wording is used in every call site (auto-refresh, manual
 * refresh, per-project hooks, dashboard rollups).
 *
 * `eq null` is the OData v4 standard for "field unset" but on this
 * TYRO tenant the F&O dual-write surface populates the column
 * with an empty string for non-intercompany rows instead of NULL —
 * so a pure `eq null` clause leaks intercompany==='' rows back into
 * the cache. We catch both shapes here. The whole expression is
 * pre-wrapped in parentheses so call sites can splice it in with
 * `${NON_INTERCOMPANY_FILTER}` without worrying about `and`/`or`
 * precedence.
 */
export const NON_INTERCOMPANY_FILTER =
  "(mserp_intercompanyinventtransid eq null or mserp_intercompanyinventtransid eq '')";

/** Projects whose group-INTERNAL sales invoices still count as realised.
 *
 *  `NON_INTERCOMPANY_FILTER` exists so group revenue is never counted twice.
 *  This list is a deliberate per-project waiver of it, **on the sales side
 *  only**, and it must stay byte-identical to
 *  `INTERCOMPANY_SALES_EXCEPTIONS` in tyro-project-mcp
 *  (`src/tyro_mcp/tools/projects.py`) — the chat and this screen are read
 *  side by side and a project must not show a margin in one and 0 in the other.
 *
 *  PRJ000002685 (2.000 MT SBM // ZEHABU // TYRO FOODS TR, segment Djibouti):
 *  measured 2026-09-07 on live data. The cargo is bought from an external
 *  supplier (ZEHABU GENERAL TRADING FZCO) by `dmes` and sold inside the group
 *  to ARASA (`darg`) at the full planned 600 USD/t. Both sales invoices
 *  (821600 / 821601, 792.000 USD) carry `mserp_intercompanyinventtransid`
 *  (DARGILK000021196 / ...194) while the purchase invoices (ENA/032-033/2026)
 *  do not. So the filter zeroed realised sales, and the both-sides gate in
 *  `realizedPLTable` then also dropped the 653.400 of real purchase — the
 *  project contributed exactly nothing to the LIVE_PL table, not even a loss.
 *
 *  ⚠️ SALES ONLY. The purchase leg of an intercompany transfer is the other
 *  half of the same movement; waiving the filter there would add the
 *  group-internal purchase on top of the external one and double the cost.
 *  The purchase side has its own ORDER-level waiver for group purchases whose
 *  selling half is not in the project: `INTERCOMPANY_PURCHASE_EXCEPTIONS`
 *  (`intercompanyPairs.ts`, read through `PURCHASE_IC_FILTER`).
 *
 *  ⚠️ Bu paragraf 2026-09-07'de "Power BI'da bu istisna YOK, Power BI Version
 *  tablosu 0 okur" diyordu ve ARTIK GEÇERLİ DEĞİL: 21.09'daki v5 aktarımı
 *  ağustos için 10.560 taşıyor (aşağıdaki ölçüme bakınız). İki yüzey aynı
 *  rakamı söylüyor. Ekranda hiçbir uzlaştırma uyarısı YOK — o uyarı
 *  2026-09-07'de istek üzerine kaldırılmıştı ve geri konmadı.
 *
 *  ⚠️ **LİSTE 2026-09-18'DE BOŞALTILDI, 2026-09-22'DE GERİ KONDU.**
 *  Boşaltma istek üzerineydi (sahada: "ağustosta bu gelmeyecekti neden
 *  geliyor") ve üç gerekçeden biri BUGÜN ÖLÇÜMLE YANLIŞLANDI: o gün "yeni
 *  Power BI aktarımı ağustos gerçekleşenini 0 diyor" yazılmıştı; 21.09'da
 *  gelen v5 aktarımı 0 DEMİYOR — `powerbiPL.ts` "2026-08" satırı
 *  realQtyTons 1.320 / realRevenueUsd 792.000 / **realPLUsd 10.560**.
 *  Yani Power BI da bu satışı gerçekleşen sayıyor.
 *
 *  ⚠️ **VE YUKARIDAKİ "138.600" RAKAMI YANLIŞTI.** O sayı brüt kâr
 *  (792.000 − 653.400); bu ekranın hesabı ise KATKI PAYI —
 *  `realizedPLTable.ts` `rawRealRevenue - rawRealPurchase - realExpenseUsd`
 *  yazıyor, yani gerçekleşen gideri ZATEN düşüyor. Ölçüldü (2026-09-22,
 *  canlı):
 *    · DMESMSN003034 · İHRACAT KONTEYNER - NAVLUN · 723012 · 138.600
 *      hesap tipi `General accounting` → maliyet (+)
 *    · DMESMSN003035 · FİYAT FARKI DJIBOUTI-GIRESUN SBM · 710041 · 10.560
 *      hesap tipi `Customer` → yansıtma (−)
 *    · toplam gerçekleşen gider 128.040 (97 USD/t)
 *  ⇒ 792.000 − 653.400 − 128.040 = **10.560**, aktarımla BİREBİR aynı.
 *
 *  ⚠️ **İKİ GİDER SATIRI PROJEYE İKİ AYRI YOLDAN BAĞLANIYOR** ve ikisi de
 *  `actualExpenseRollup`ın zincirinde var: navlun satırı `mserp_projectnum`
 *  ve dağıtımın `mserp_etgtryprojid`i ile DOĞRUDAN; fiyat farkı satırının
 *  ikisi de BOŞ ve yalnız `mserp_inventdimid` (#00000001504D16A9) →
 *  `mserp_inventdimension2 = PRJ000002685` üzerinden bağlanıyor. Zincirin
 *  boyut halkası çıkarılırsa bu proje 128.040 yerine 138.600 gider okur ve
 *  gerçekleşeni 10.560 yerine 0 çıkar.
 *
 *  Açık iş sorusu DEĞİŞMEDİ: Arasa'nın karşı siparişleri (ARATAS000107338/40)
 *  hâlâ `Received`, yani grup kargoyu dışarıya henüz satmadı. Karar
 *  kullanıcınındır (2026-09-22) ve Power BI da aynı yöne geçtiği için iki
 *  yüzey artık aynı rakamı söylüyor.
 *
 *  ⚠️ İKİ REPO BİRLİKTE: `tyro-project-mcp`teki `INTERCOMPANY_SALES_EXCEPTIONS`
 *  (`src/tyro_mcp/tools/projects.py`, 9 testle çivili) DE bu projeyi taşımalı.
 *  Taşımadığı sürece sohbet 0 der, bu ekran 10.560 — kaçınılan şeyin ta
 *  kendisi. O repo bu makinede yok, doğrulanmadı.
 *
 *  Buraya bir proje EKLEMEK, plain kuralın bilinçli bir feragatidir ve
 *  yukarıdaki ölçüm/gerekçe kalıbıyla yazılır. */
export const INTERCOMPANY_SALES_EXCEPTIONS: readonly string[] = [
  "PRJ000002685",
];

/** The exception list narrowed to the projects actually being queried.
 *
 *  `projIds` omitted/null means "no project narrowing" — every exception is
 *  returned, because such a query has to surface the exception rows too. */
export function intercompanySalesExceptionsIn(
  projIds?: readonly string[] | null
): string[] {
  if (projIds == null) return [...INTERCOMPANY_SALES_EXCEPTIONS].sort();
  const asked = new Set(projIds.map((p) => String(p ?? "").trim()));
  return INTERCOMPANY_SALES_EXCEPTIONS.filter((p) => asked.has(p)).sort();
}

/** Sales-side intercompany filter: the plain rule, WIDENED for exceptions.
 *
 *  The clause is widened with `or mserp_etgtryprojid eq 'X'` rather than
 *  dropped — dropping it would let every OTHER project's intercompany rows
 *  into the same chunked query. With no exception among `projIds` this returns
 *  `NON_INTERCOMPANY_FILTER` unchanged, so the ordinary path is untouched.
 *
 *  Safe to reuse across `In(...)` chunks: a chunk whose `In` list excludes the
 *  exception project can never match the extra `or`, so passing the full id
 *  list is equivalent to passing each chunk. */
export function salesIntercompanyFilter(
  projIds?: readonly string[] | null
): string {
  const exc = intercompanySalesExceptionsIn(projIds);
  if (exc.length === 0) return NON_INTERCOMPANY_FILTER;
  const ors = exc.map((p) => `mserp_etgtryprojid eq '${p}'`).join(" or ");
  return (
    "(mserp_intercompanyinventtransid eq null" +
    " or mserp_intercompanyinventtransid eq ''" +
    ` or ${ors})`
  );
}

/** Maximum project IDs per `Microsoft.Dynamics.CRM.In(...)` clause.
 *
 *  At ~12 chars per project ID + URL-encoded quotes/commas (~22 chars
 *  per encoded ID), a single batch fits comfortably under Dataverse's
 *  ~16KB URL ceiling AND under the smaller proxy/CDN limits some
 *  enterprise networks impose between the browser and Dataverse.
 *
 *  Originally sized at 100; reduced to 50 after a follow-up 400 still
 *  hit the Gemi Planı step on `mserp_tryaiprojectshiprelationentities`
 *  with full chunks. F&O virtual entities can be touchier with large
 *  `In(...)` lists than regular Dataverse tables — 50 keeps each URL
 *  under ~1.5KB and gives the server a smaller working set per
 *  request. 440 projects → 9 sequential fetches, still fast. */
const PROJID_CHUNK_SIZE = 50;

function buildInFilter(field: string, projids: string[]): string {
  if (projids.length === 0) {
    // Empty list — return nothing rather than blowing up the server.
    return `${field} eq null`;
  }
  return `Microsoft.Dynamics.CRM.In(PropertyName='${field}',PropertyValues=[${projids
    .map((p) => `'${p}'`)
    .join(",")}])`;
}

/** Read the cached financing-order ID list (sales or purchase). Returns
 *  `[]` when the cache slot is missing — callers then skip the filter
 *  entirely so the chain still works on first run before refresh. */
export function readFinancingIds(cacheKey: string): string[] {
  const cached = readCache<string>(cacheKey);
  // İstisna siparişleri okurken de düşer: istisnadan ÖNCE yazılmış bir önbellek
  // onları bir sonraki yenilemeye kadar gizlemeye devam ederdi.
  return (cached?.value ?? []).filter((id) => !FINANCING_ORDER_EXCEPTIONS.has(id));
}

/** Read the cached Finansman sales-ID list as a Set for O(1) lookup
 *  during client-side row filtering. F&O virtual entities reject
 *  `not Microsoft.Dynamics.CRM.In(...)` filters with a 405, so every
 *  consumer that wants Finansman exclusion has to filter rows after
 *  the fetch — using this Set. */
export function getFinancingSalesIdSet(): Set<string> {
  return new Set(readFinancingIds(FINANCING_SALES_IDS_CACHE));
}

/** Counterpart of `getFinancingSalesIdSet` for the buy side. */
export function getFinancingPurchIdSet(): Set<string> {
  return new Set(readFinancingIds(FINANCING_PURCH_IDS_CACHE));
}

function readProjids(): string[] {
  const cached = readCache<Record<string, unknown>>(ENTITY_SETS.projects);
  return (cached?.value ?? [])
    .map((p) => p.mserp_projid as string | undefined)
    .filter((s): s is string => !!s);
}

/**
 * Read the union of parent project IDs AND sub-project IDs from cache.
 *
 * Why this exists: sub-project IDs carry the SAME semantic weight as
 * parent project IDs throughout the rest of the F&O data model. Child
 * entities (ship-plan, expense, sales, purchase, monthly-sales) use
 * the same FK columns (`mserp_tryshipprojid`, `mserp_etgtryprojid`,
 * `mserp_purchtable_etgtryprojid`) to point at EITHER a parent project
 * or a sub-project. The custom F&O work by consultants on this TYRO
 * tenant treats them as peers — when a project gets split into voyage
 * legs, the parent header stops being the join target and each sub-project
 * gets its own ship-plan / expense / sales / purchase / actual cost rows.
 *
 * Consequence: every "fetch child rows by project FK" step that wants
 * the rows currently rendered for sub-projects must use the union. The
 * "Proje Satırları" step still uses `readProjids()` because per-user
 * spec sub-project line items should remain EMPTY (parents own the
 * line catalogue; sub-projects represent split voyages on the same
 * catalogue, not separate orders).
 */
function readAllScopedProjids(): string[] {
  const projCache = readCache<Record<string, unknown>>(ENTITY_SETS.projects);
  const subCache = readCache<Record<string, unknown>>(ENTITY_SETS.subProject);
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
}

/**
 * Maximum number of HTTP requests in flight at once when fanning out
 * a chunked fetch. Browser HTTP/2 allows ~100 concurrent streams per
 * origin, but Dataverse virtual entities have their own rate-limiter
 * + throttle. Hard fan-out of all 20+ chunks at once was triggering
 * 429s; each 429 triggers a retry chain (1s, 2s, 3s backoff × 3),
 * which inflated total step time and looked like a hang. Cap at 6 to
 * stay under Dataverse's concurrency tolerance while still amortising
 * away from pure-sequential.
 */
export const MAX_CONCURRENT_CHUNKS = 6;

/**
 * Run an array of async tasks with a bounded concurrency. Generic
 * worker-pool: every task is a thunk that produces a Promise; we keep
 * `concurrency` workers pulling the next thunk until the queue is
 * empty. Order of results matches input order so callers can splice
 * them straight into a concatenated result array.
 */
export async function runWithConcurrency<T>(
  factories: Array<() => Promise<T>>,
  concurrency: number
): Promise<T[]> {
  const results: T[] = new Array(factories.length);
  let next = 0;
  async function worker(): Promise<void> {
    while (true) {
      const i = next++;
      if (i >= factories.length) return;
      results[i] = await factories[i]();
    }
  }
  await Promise.all(
    Array.from({ length: Math.min(concurrency, factories.length) }, () =>
      worker()
    )
  );
  return results;
}

/**
 * Run `client.listAll` once per chunk of project IDs and concatenate
 * the results. Drops a request URL of ~10KB+ down to ~2.5KB per call,
 * which keeps Dataverse + any proxy in the path happy. Returns the
 * combined value list and a summed `totalCount` for the success toast.
 *
 * Use this for any `mserp_*` child entity that's filtered by an IN
 * clause over the projects-cache project IDs (lines, ship, expense).
 */
export async function listAllByInChunked<T>(
  client: DataverseClient,
  entitySet: string,
  field: string,
  projids: string[],
  baseQuery: Omit<ODataQuery, "$filter">,
  chunkSize: number = PROJID_CHUNK_SIZE,
  /** Optional clause AND-ed onto the IN filter for every chunk —
   *  e.g. `mserp_intercompanyinventtransid eq null` for the sales /
   *  purchase fetches. Wrapped in parens so OR-chains at the caller
   *  side still bind correctly. */
  extraFilter?: string
): Promise<{ value: T[]; totalCount?: number }> {
  if (projids.length === 0) {
    // Empty list → no fetch (server would otherwise scan the entire entity).
    return { value: [], totalCount: 0 };
  }
  // Build chunk factory thunks, then run them with bounded
  // concurrency. Pure Promise.all over 20+ requests triggered
  // Dataverse rate-limiting (429 + retry chain) which inflated the
  // refresh into a perceived hang. `runWithConcurrency` caps at
  // `MAX_CONCURRENT_CHUNKS` so the server-side queue stays calm.
  const factories: Array<() => Promise<{ value: T[]; totalCount?: number }>> =
    [];
  for (let i = 0; i < projids.length; i += chunkSize) {
    const chunk = projids.slice(i, i + chunkSize);
    const inClause = buildInFilter(field, chunk);
    const $filter = extraFilter
      ? `${inClause} and (${extraFilter})`
      : inClause;
    factories.push(() =>
      client.listAll<T>(entitySet, {
        ...baseQuery,
        $filter,
      })
    );
  }
  const results = await runWithConcurrency(factories, MAX_CONCURRENT_CHUNKS);
  const all: T[] = [];
  let totalCount: number | undefined;
  for (const result of results) {
    all.push(...result.value);
    if (typeof result.totalCount === "number") {
      totalCount = (totalCount ?? 0) + result.totalCount;
    }
  }
  return { value: all, totalCount };
}

/**
 * Same chunking pattern but for `$apply` aggregates. Each chunk runs an
 * independent groupby so the (projid, currencycode) pairs can simply
 * be concatenated — they don't overlap across chunks since each project
 * lives in exactly one chunk. Chunks fire in PARALLEL (see
 * `listAllByInChunked` for rationale).
 */
export async function applyByInChunked<T>(
  client: DataverseClient,
  entitySet: string,
  field: string,
  projids: string[],
  buildApply: (inClause: string) => string,
  chunkSize: number = PROJID_CHUNK_SIZE
): Promise<{ value: T[] }> {
  if (projids.length === 0) return { value: [] };
  // Bounded concurrency — see `listAllByInChunked` for rationale.
  // Aggregate queries hit the same Dataverse rate-limiter as raw
  // fetches; firing 20+ at once on the F&O virtual entity tripped
  // the throttle and triggered retry chains that looked like a hang.
  const factories: Array<() => Promise<{ value: T[] }>> = [];
  for (let i = 0; i < projids.length; i += chunkSize) {
    const chunk = projids.slice(i, i + chunkSize);
    const inClause = buildInFilter(field, chunk);
    const apply = buildApply(inClause);
    factories.push(() => client.list<T>(entitySet, { $apply: apply }));
  }
  const results = await runWithConcurrency(factories, MAX_CONCURRENT_CHUNKS);
  const all: T[] = [];
  for (const result of results) {
    all.push(...result.value);
  }
  return { value: all };
}

/** Intercompany İŞARETLİ siparişlerin eşleşme anahtarları (`intercompanyPairs.ts`).
 *  Satış istisnasındaki projelerin işaretli satışı gerçekleşen sayıldığı için
 *  eşleştirilmez. */
export async function fetchFlaggedOrderKeys(
  client: DataverseClient,
  side: InvoiceSide,
  projids: string[]
): Promise<Set<string>> {
  const res = await applyByInChunked<Record<string, unknown>>(
    client,
    side.entitySet,
    side.projField,
    projids,
    (inClause) =>
      `filter((${inClause}) and ${IC_FLAGGED_FILTER})/groupby((${side.projField},mserp_currencycode,${side.idField}),aggregate(mserp_lineamount with sum as total))`
  );
  const skip = side === SALES_SIDE ? INTERCOMPANY_SALES_EXCEPTIONS : [];
  return flaggedOrderKeys(res.value, side, skip);
}

/** Gerçekleşen satış ya da alım, (proje, para birimi) başına — `salesAggregateByProject`
 *  ve `purchaseAggregateByProject` önbelleklerinin şekli. Toplu yenileme ve Projeler
 *  sayfası ikisi de bunu çağırır. Finansman siparişi sunucuda elenemiyor (F&O
 *  `not In(...)` reddediyor), o yüzden sipariş numarası groupby anahtarında. */
export async function fetchRealizedAggregate(
  client: DataverseClient,
  side: InvoiceSide,
  projids: string[]
): Promise<Record<string, unknown>[]> {
  const isSales = side === SALES_SIDE;
  const filter = isSales ? salesIntercompanyFilter(projids) : PURCHASE_IC_FILTER;
  const qty = isSales ? ",mserp_qty with sum as qty" : "";
  const run = (withName: boolean) =>
    applyByInChunked<Record<string, unknown>>(
      client,
      side.entitySet,
      side.projField,
      projids,
      (inClause) =>
        `filter((${inClause}) and (${filter}))/groupby((${side.projField},mserp_currencycode,${side.idField}${withName ? `,${side.nameField}` : ""}),aggregate(mserp_lineamount with sum as total${qty},$count as cnt))`
    );
  // Toplu yenileme ilk hatada durur: eşleşme ya da adla gruplama reddedilirse
  // kural kapanır (ad yoksa hiçbir sipariş grup şirketi sayılmaz), adım düşmez.
  const offRule = (what: string) => (err: unknown) => {
    // eslint-disable-next-line no-console
    console.warn(`[refreshAll] intercompany eşleşmesi kapalı (${what}):`, err);
  };
  const [result, flagged] = await Promise.all([
    run(true).catch((err) => (offRule("ad ile gruplama")(err), run(false))),
    fetchFlaggedOrderKeys(client, isSales ? PURCHASE_SIDE : SALES_SIDE, projids).catch(
      (err) => (offRule("işaretli siparişler")(err), new Set<string>())
    ),
  ]);
  const financing = isSales ? getFinancingSalesIdSet() : getFinancingPurchIdSet();
  const skip = new Set([...financing, ...internalHalfOrderIds(result.value, side, flagged)]);
  return rollUpByProject(result.value, side, skip, isSales);
}

/* ─────────── Main entry ─────────── */

/**
 * Run the full sequential refresh. Returns when every step has either
 * succeeded or one has thrown. Caller fires the toast.
 *
 * On the first failure the loop stops and `RefreshResult.failedStep`
 * carries the offending step's label — partial caches written before
 * the failure stay in localStorage (so a partial refresh is still
 * useful to the user).
 */
export async function refreshAllEntities(
  onProgress?: (p: RefreshProgress) => void
): Promise<RefreshResult> {
  const startedAt = Date.now();
  const client = getDataverseClient();
  const completed: string[] = [];
  let projectCount: number | undefined;

  type Step = { label: string; run: () => Promise<void> };

  const steps: Step[] = [
    {
      // EN BAŞTA: aşağıdaki adımların hiçbiri kura dokunmuyor ama
      // ekranlar dokunuyor, ve yenileme yarıda kalırsa elde en azından
      // doğru kur kalsın. Ucuz da: beş çift, paralel.
      label: "Döviz Kurları",
      run: async () => {
        const rates = await fetchLiveFxRates();
        if (Object.keys(rates).length === 0) return;
        setLiveFxRates(rates);
        writeCache(FX_CACHE_KEY, {
          fetchedAt: new Date().toISOString(),
          value: [rates as unknown as Record<string, unknown>],
        });
      },
    },
    {
      label: "Projeler",
      run: async () => {
        const result = await client.listAll<Record<string, unknown>>(
          ENTITY_SETS.projects,
          {
            $filter: PROJECTS_FILTER,
            $select: PROJECT_COLUMNS.join(","),
            $count: true,
          }
        );
        writeCache(ENTITY_SETS.projects, {
          fetchedAt: new Date().toISOString(),
          value: result.value,
          totalCount: result.totalCount,
        });
        // Capture for the success toast — prefer the server's `$count`
        // total when present, fall back to in-memory length otherwise.
        projectCount = result.totalCount ?? result.value.length;
      },
    },
    {
      label: "Proje Satırları",
      run: async () => {
        const projids = readProjids();
        const result = await listAllByInChunked<Record<string, unknown>>(
          client,
          ENTITY_SETS.lines,
          "mserp_projid",
          projids,
          {
            $select: PROJECT_LINE_COLUMNS.join(","),
            $count: true,
          }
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
      run: async () => {
        // Sub-project rows scoped to the already-cached project IDs.
        // FK = `mserp_projid` (parent project header). Plus an
        // extra server-side filter on `mserp_dlvmodeid eq 'Gemi'`
        // to mirror the parent project scope — non-sea sub-projects
        // shouldn't make it into the cache. Many parents have zero
        // sub-rows; the IN filter just narrows the response.
        const projids = readProjids();
        const result = await listAllByInChunked<Record<string, unknown>>(
          client,
          ENTITY_SETS.subProject,
          "mserp_projid",
          projids,
          {
            $select: SUB_PROJECT_COLUMNS.join(","),
            $count: true,
          },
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
      run: async () => {
        // Detail rows scoped to the sub-project IDs we just wrote.
        // FK = `mserp_subprojectid`. Reads the freshly-written
        // sub-project cache to know which IDs are in scope.
        const cached = readCache<Record<string, unknown>>(
          ENTITY_SETS.subProject
        );
        const subProjIds = (cached?.value ?? [])
          .map((r) => r.mserp_subprojectid as string | undefined)
          .filter((s): s is string => !!s);
        if (subProjIds.length === 0) {
          // No sub-projects in scope → nothing to fetch. Write an
          // empty cache so the inspector reflects "0 rows" instead
          // of dangling stale data from a previous refresh.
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
          subProjIds,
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
      run: async () => {
        // $select includes the full SHIP_COLUMNS list, with the
        // `_bigint` shadow lookups kept paired with their friendly
        // counterparts. F&O virtual entities resolve these as pairs
        // — separating them caused a "property not found" 400. Don't
        // re-touch the lookup section without re-testing.
        //
        // Scope: UNSCOPED — fetch every ship-plan row. The entity is
        // tiny (~545 rows total) and the payment-pending alert
        // (usePendingPayments) reads this cache DIRECTLY, so it must
        // hold EVERY voyage. The previous `readAllScopedProjids()` IN
        // filter (parent + sub-project ids) under-counted the alert:
        // any pending voyage whose projid wasn't in the projects cache
        // at fetch time — a briefly-stale header, a failed IN chunk —
        // was silently dropped (observed: a pending PRJ missing from
        // the card while it was present server-side). composeProjects
        // looks ships up BY project id, so surplus ship rows with no
        // matching project are simply ignored — an unscoped fetch is
        // safe there. `$select` still trims the payload / cache.
        const result = await client.listAll<Record<string, unknown>>(
          ENTITY_SETS.ship,
          {
            $select: SHIP_COLUMNS.join(","),
            $count: true,
          }
        );
        writeCache(ENTITY_SETS.ship, {
          fetchedAt: new Date().toISOString(),
          value: result.value,
          totalCount: result.totalCount,
        });
      },
    },
    {
      // Vessel master lookup — runs RIGHT AFTER Gemi Planı so the
      // ship cache that the helper enriches is the freshly-written
      // one. Order matters; if Gemi Planı failed earlier in the
      // chain, this step has nothing to enrich and bails gracefully.
      label: "Gemi Bilgileri",
      run: async () => {
        await fetchVesselMasterAndEnrichShipCache(client);
      },
    },
    {
      label: "Tahmini Gider Toplamı",
      run: async () => {
        // Was previously a raw-row fetch into the
        // `mserp_tryaiotherexpenseentities` cache — that table grew past
        // the localStorage 5MB quota once sub-project IDs joined the
        // union. Now we fetch the same rows but aggregate client-side
        // into a tiny per-(projid, expenseType) summary BEFORE writing
        // to cache: 3 columns + FormattedValue × ~3000 rows → ~440
        // projects × 3-5 expense types = ~2000 aggregate entries,
        // shrinking the cache from ~900 KB to ~150 KB.
        //
        // Bucketing (Freight / Insurance / Duties / Other) happens in
        // the composer based on `expenseTypeLabel` — keeping it
        // client-side means F&O can rename/add expense types without
        // refresh-chain changes. Raw line-by-line render
        // (EstimatedExpenseCard, Veri Yönetimi inspector) is fed by
        // the on-demand `useProjectEstimatedExpense` hook.
        //
        // Scope: parent + sub-project IDs — sub-projects book their
        // own expense rows under the same FK.
        //
        // FK reconciliation (calibrated to Power BI + verified across
        // segments): estimate rows land on EITHER `mserp_tryplanprojectid`
        // (plan-detail) OR `mserp_etgtryprojid` (header) — mutually
        // exclusive per row, and NEITHER is universally complete:
        //   • Eritrea / Iran payment → header fuller (adds Broker/Banka
        //     komisyonu) and matches PBI to the cent.
        //   • ORGANIK01 → header EMPTY, plan carries the estimate.
        //   • PRJ000002632 → plan fuller (5.5 vs header 4.0).
        //   • Iraq / most → identical.
        // So per project we take the FK whose unit-total is HIGHER (the
        // fuller estimate); ties keep plan (historical default). This
        // matches PBI for EM without breaking organic / tahıl / 2632.
        const projids = readAllScopedProjids();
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
        const rows: EstimatedExpenseAggregateRow[] =
          reconcileEstimatedExpense(planRes.value, headerRes.value);
        writeCache(ESTIMATED_EXPENSE_AGGREGATE_CACHE, {
          fetchedAt: new Date().toISOString(),
          value: rows,
          totalCount: rows.length,
        });
      },
    },
    // NOTE: "Gerçekleşen Gider" intentionally OUT of the global
    // refresh chain. The entity is granular distribution lines and
    // its payload (~5-10 MB depending on tenant scope) blew the
    // browser localStorage quota when bundled alongside lines, ship,
    // expense, sales, etc. Inspector tab fetches per-project on
    // demand instead (same pattern as `sales` invoices). When the
    // dashboard later needs cross-project actual-expense rollups
    // we'll add a server-side `$apply=groupby` aggregate step here
    // — small per-project totals only.
    {
      // Build the exclusion list of sales orders flagged "Finansman"
      // on the sales header (`mserp_etgordertype`). Their invoice
      // trans rows are financing entries, not realised commercial
      // activity. Downstream sales steps + per-project hooks splice
      // a single `not In(salesid, ...)` clause keyed off this cache
      // so the rows are dropped server-side rather than after the
      // fact. Step label leads with "Hariç" to make it clear we're
      // pulling these IDs to EXCLUDE, not to surface.
      label: "Gerçekleşen Satış",
      run: async () => {
        // `mserp_etgordertype` is an Edm.Int32 option-set on the
        // sales header — a server-side `eq 'Finansman'` 400's with
        // "incompatible operand types". We don't know the numeric
        // Hardcoded financing code (200000007) + targeted filter
        // via `fetchFinancingOrderIds`. One small server-side
        // request, no full-header pull.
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
      // Counterpart of "Gerçekleşen Satış" for the buy side:
      // vendor purchase orders flagged as financing on
      // `mserp_tryaipurchtableentities`. Their invoice rows are
      // excluded from realised-purchase math via the same
      // `not In(...)` mechanism.
      label: "Gerçekleşen Satınalma",
      run: async () => {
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
    // NOTE: "Satınalma Faturaları" intentionally OUT of the bulk
    // refresh. The master `mserp_tryaivendinvoicetransentities` cache
    // grew past the localStorage 5MB quota once sub-project IDs joined
    // the FK union scope. Now fetched per-selected-project on-demand
    // via `useProjectPurchases(projectNo)` — same lazy pattern as
    // `useProjectInvoices` (sales). Veri Yönetimi → "Satınalma
    // Faturaları" tab + BudgetSalesCard ("Alım" side) both bind to
    // that hook.
    // NOTE: "Tahmini Bütçe (Segment)" intentionally OUT of the bulk
    // refresh. The entity is whole-tenant in scope (every segment ×
    // year × month combination) — fetching it for every refresh wastes
    // bandwidth + cache when only the SELECTED project's segment is
    // ever rendered (Veri Yönetimi "Tahmini Bütçe (Segment)" tab).
    // Now fetched on-demand by `useSegmentBudget(segment)` when the
    // user clicks a project.
    {
      label: "Satış Toplamları",
      run: async () => {
        // Satış: üst + alt projeler. Intercompany sunucuda, finansman ve
        // grup içi transferin işaretsiz yarısı istemcide düşer
        // (`fetchRealizedAggregate`). `qty` gerçekleşen tonajı taşır.
        const value = await fetchRealizedAggregate(client, SALES_SIDE, readAllScopedProjids());
        writeCache("salesAggregateByProject", { fetchedAt: new Date().toISOString(), value });
      },
    },
    {
      label: "Satınalma Toplamları",
      run: async () => {
        // Alım: satış adımının aynası, vendor-invoice entity'sinde.
        const value = await fetchRealizedAggregate(client, PURCHASE_SIDE, readAllScopedProjids());
        writeCache("purchaseAggregateByProject", { fetchedAt: new Date().toISOString(), value });
      },
    },
    {
      label: "Bütçe Toplamları",
      run: async () => {
        // Segment × month budget for the E.M Bakış realized-vs-projected
        // table. The entity is small (~1.3k rows) and has no project FK,
        // so we pull it raw and fold to per-(segment, month) net P&L
        // client-side (Dataverse rejects groupby on the datetime
        // `mserp_year`). See `segmentBudget.ts`.
        const result = await client.listAll<Record<string, unknown>>(
          "mserp_tryaiprojectbudgetlineentities",
          {
            $select: BUDGET_COLUMNS.join(","),
            $count: true,
          }
        );
        writeCache(SEGMENT_BUDGET_BY_MONTH_CACHE, {
          fetchedAt: new Date().toISOString(),
          value: aggregateSegmentBudgetByMonth(result.value),
        });
      },
    },
    // NOTE: "Proje × Ay Satış" intentionally REMOVED from the refresh
    // chain. The `salesByProjectMonth` cache it produced was written
    // every refresh but NEVER read by any consumer — pure dead weight
    // pulling tens of thousands of raw invoice rows for nothing. The
    // step took 60-90s after sub-project elevation (10+ parallel
    // chunks × heavy paginated `listAll`), making the whole refresh
    // feel hung. If a future dashboard surface ever needs a monthly
    // sales trend, add it as a server-side groupby aggregate
    // (`$apply=groupby((projid, year(date), month(date)), aggregate(...))`)
    // instead of pulling raw rows.
    // NOTE: "Gerçekleşen Gider Toplamları" intentionally OUT of the
    // refresh chain. The 4-stage rollup pipeline (inventdimb + dist +
    // expense-line + refmap) ran 1+ minute even with parallel chunks
    // and made the auto-refresh feel broken to users who don't open
    // the P&L Cost page. Now lazy-loaded by `useActualExpenseRollup`
    // when the P&L Cost page mounts, with a manual refresh button on
    // the page itself.
  ];

  for (let i = 0; i < steps.length; i++) {
    const step = steps[i];
    onProgress?.({ step: i + 1, totalSteps: steps.length, label: step.label });
    try {
      await step.run();
      completed.push(step.label);
    } catch (err) {
      return {
        ok: false,
        completedSteps: completed,
        failedStep: step.label,
        errorMessage: err instanceof Error ? err.message : String(err),
        durationMs: Date.now() - startedAt,
        projectCount,
      };
    }
  }

  // The Trade Cost rollup is derived from invoice + expense entities
  // that just changed underneath us. The rollup itself isn't part of
  // the refresh chain (it would add 1+ minute) — but leaving the old
  // snapshot in place after a successful refresh would let the user
  // see stale aggregates next time they open the page. Invalidating
  // the cache here means the next mount of `useActualExpenseRollup`
  // sees an empty snapshot, runs the lazy auto-fetch, and shows the
  // TYRO AI progress UI so the user knows it's recomputing.
  clearCache(ACTUAL_EXPENSE_ROLLUP_CACHE);
  // Same reasoning for the E.M Bakış month-resolved realised sales/purchase
  // cache (`useRealizedByMonth`): the invoice rows it buckets just changed,
  // so drop it → next Dashboard mount sees empty coverage and re-fetches.
  // String literal (not the imported const) to avoid a refreshAll ↔
  // realizedByMonth circular import — keep in sync with
  // `REALIZED_BY_MONTH_CACHE` in `realizedByMonth.ts`.
  clearCache("realizedByMonth");

  return {
    ok: true,
    completedSteps: completed,
    durationMs: Date.now() - startedAt,
    projectCount,
  };
}
