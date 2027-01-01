import { getDataverseClient, type DataverseClient } from "@/freight/lib/dataverse";
import { fetchAllFxRates } from "@/freight/lib/finance/liveFx";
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


export const PROJECT_ID_EXCEPTIONS: readonly string[] = [];

export const MAIN_TRADER_ID = "TRD-OGM";

import { TERMINAL_SEGMENT } from "@/lib/fixtures/world";
export const SEGMENT_EXITS = { [TERMINAL_SEGMENT]: "2026-07-01" };

function segmentExitClause(seg: string, effective: string): string {
  return `not (mserp_dmoprojectsegment eq '${seg}' and mserp_executionperiod ge ${effective}T00:00:00Z)`;
}

export const PROJECTS_FILTER = (() => {
  const trader = `mserp_maintraderid eq '${MAIN_TRADER_ID}'`;
  const segment = "mserp_dmoprojectsegment ne null";
  const orChain = PROJECT_ID_EXCEPTIONS.map(
    (id) => `mserp_projid eq '${id}'`
  ).join(" or ");
  const base =
    PROJECT_ID_EXCEPTIONS.length === 0
      ? `${segment} and ${trader}`
      : `(${segment} or ${orChain}) and ${trader}`;
  return Object.entries(SEGMENT_EXITS)
    .sort(([a], [b]) => a.localeCompare(b))
    .reduce(
      (acc, [seg, effective]) => `${acc} and ${segmentExitClause(seg, effective)}`,
      base
    );
})();

export function describeProjectFilter(): string {
  const lines = [
    `• Ana trader (mserp_maintraderid) = ${MAIN_TRADER_ID} — istisnasız`,
    "• Segment (mserp_dmoprojectsegment) dolu (boş olmayan)",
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
  projects: "mserp_extdmoprojecttableentities",
  subProject: "mserp_dmosubprojectentities",
  subProjectDetail: "mserp_dmosubprojectdetailsentities",
  ship: "mserp_dmoaiprojectshiprelationentities",
  lines: "mserp_dmoaiprojectlineentities",
  expense: "mserp_dmoaiotherexpenseentities",
  actualExpense: "mserp_dmoaifrtexpenselinedistlineentities",
  purchase: "mserp_dmoaivendinvoicetransentities",
  salesTable: "mserp_dmoaisalestableentities",
  purchTable: "mserp_dmoaipurchtableentities",
  vesselTable: "mserp_dmofleetvesseltableentities",
} as const;

export const FINANCING_SALES_IDS_CACHE = "financingSalesIds";
export const FINANCING_PURCH_IDS_CACHE = "financingPurchIds";

export const ACTUAL_EXPENSE_ROLLUP_CACHE = "actualExpenseRollup_v5";

export const ESTIMATED_EXPENSE_AGGREGATE_CACHE =
  "estimatedExpenseAggregateByProject";

export interface EstimatedExpenseAggregateRow {
  projectNo: string;
  expenseTypeCode: string;
  expenseTypeLabel: string;
  totalUnitUsd: number;
  rowCount: number;
}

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
      const code = String(row.mserp_dmoexpensetype ?? "").trim();
      const label = String(
        row["mserp_dmoexpensetype@OData.Community.Display.V1.FormattedValue"] ??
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
  const planMap = build(planRows, "mserp_dmoplanprojectid");
  const headerMap = build(headerRows, "mserp_extdmoprojid");
  const out: EstimatedExpenseAggregateRow[] = [];
  const allProjids = new Set<string>([
    ...planMap.keys(),
    ...headerMap.keys(),
  ]);
  for (const projectNo of allProjids) {
    const plan = planMap.get(projectNo);
    const header = headerMap.get(projectNo);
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
  step: number;
  totalSteps: number;
  label: string;
}

export interface RefreshResult {
  ok: boolean;
  completedSteps: string[];
  failedStep?: string;
  errorMessage?: string;
  durationMs: number;
  projectCount?: number;
}


export async function fetchVesselMasterAndEnrichShipCache(
  client: DataverseClient
): Promise<{ vesselCount: number; enrichedShipCount: number }> {
  const masterResult = await client.listAll<Record<string, unknown>>(
    ENTITY_SETS.vesselTable,
    {
      $select: VESSEL_TABLE_COLUMNS.join(","),
      $count: true,
    }
  );
  writeCache(ENTITY_SETS.vesselTable, {
    fetchedAt: new Date().toISOString(),
    value: masterResult.value,
    totalCount: masterResult.totalCount,
  });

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


export const NON_INTERCOMPANY_FILTER =
  "(mserp_intercompanyinventtransid eq null or mserp_intercompanyinventtransid eq '')";

export const INTERCOMPANY_SALES_EXCEPTIONS: readonly string[] = [];

export function intercompanySalesExceptionsIn(
  projIds?: readonly string[] | null
): string[] {
  if (projIds == null) return [...INTERCOMPANY_SALES_EXCEPTIONS].sort();
  const asked = new Set(projIds.map((p) => String(p ?? "").trim()));
  return INTERCOMPANY_SALES_EXCEPTIONS.filter((p) => asked.has(p)).sort();
}

export function salesIntercompanyFilter(
  projIds?: readonly string[] | null
): string {
  const exc = intercompanySalesExceptionsIn(projIds);
  if (exc.length === 0) return NON_INTERCOMPANY_FILTER;
  const ors = exc.map((p) => `mserp_extdmoprojid eq '${p}'`).join(" or ");
  return (
    "(mserp_intercompanyinventtransid eq null" +
    " or mserp_intercompanyinventtransid eq ''" +
    ` or ${ors})`
  );
}

const PROJID_CHUNK_SIZE = 50;

function buildInFilter(field: string, projids: string[]): string {
  if (projids.length === 0) {
    return `${field} eq null`;
  }
  return `Microsoft.Dynamics.CRM.In(PropertyName='${field}',PropertyValues=[${projids
    .map((p) => `'${p}'`)
    .join(",")}])`;
}

export function readFinancingIds(cacheKey: string): string[] {
  const cached = readCache<string>(cacheKey);
  return (cached?.value ?? []).filter((id) => !FINANCING_ORDER_EXCEPTIONS.has(id));
}

export function getFinancingSalesIdSet(): Set<string> {
  return new Set(readFinancingIds(FINANCING_SALES_IDS_CACHE));
}

export function getFinancingPurchIdSet(): Set<string> {
  return new Set(readFinancingIds(FINANCING_PURCH_IDS_CACHE));
}

function readProjids(): string[] {
  const cached = readCache<Record<string, unknown>>(ENTITY_SETS.projects);
  return (cached?.value ?? [])
    .map((p) => p.mserp_projid as string | undefined)
    .filter((s): s is string => !!s);
}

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

export const MAX_CONCURRENT_CHUNKS = 6;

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

export async function listAllByInChunked<T>(
  client: DataverseClient,
  entitySet: string,
  field: string,
  projids: string[],
  baseQuery: Omit<ODataQuery, "$filter">,
  chunkSize: number = PROJID_CHUNK_SIZE,
  extraFilter?: string
): Promise<{ value: T[]; totalCount?: number }> {
  if (projids.length === 0) {
    return { value: [], totalCount: 0 };
  }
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

export async function applyByInChunked<T>(
  client: DataverseClient,
  entitySet: string,
  field: string,
  projids: string[],
  buildApply: (inClause: string) => string,
  chunkSize: number = PROJID_CHUNK_SIZE
): Promise<{ value: T[] }> {
  if (projids.length === 0) return { value: [] };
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
  const offRule = (what: string) => (err: unknown) => {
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
      label: "Döviz Kurları",
      run: async () => {
        const rates = await fetchAllFxRates();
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
        const cached = readCache<Record<string, unknown>>(
          ENTITY_SETS.subProject
        );
        const subProjIds = (cached?.value ?? [])
          .map((r) => r.mserp_subprojectid as string | undefined)
          .filter((s): s is string => !!s);
        if (subProjIds.length === 0) {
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
      label: "Gemi Bilgileri",
      run: async () => {
        await fetchVesselMasterAndEnrichShipCache(client);
      },
    },
    {
      label: "Tahmini Gider Toplamı",
      run: async () => {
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
        const rows: EstimatedExpenseAggregateRow[] =
          reconcileEstimatedExpense(planRes.value, headerRes.value);
        writeCache(ESTIMATED_EXPENSE_AGGREGATE_CACHE, {
          fetchedAt: new Date().toISOString(),
          value: rows,
          totalCount: rows.length,
        });
      },
    },
    {
      label: "Gerçekleşen Satış",
      run: async () => {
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
    {
      label: "Satış Toplamları",
      run: async () => {
        const value = await fetchRealizedAggregate(client, SALES_SIDE, readAllScopedProjids());
        writeCache("salesAggregateByProject", { fetchedAt: new Date().toISOString(), value });
      },
    },
    {
      label: "Satınalma Toplamları",
      run: async () => {
        const value = await fetchRealizedAggregate(client, PURCHASE_SIDE, readAllScopedProjids());
        writeCache("purchaseAggregateByProject", { fetchedAt: new Date().toISOString(), value });
      },
    },
    {
      label: "Bütçe Toplamları",
      run: async () => {
        const result = await client.listAll<Record<string, unknown>>(
          "mserp_dmoaiprojectbudgetlineentities",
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

  clearCache(ACTUAL_EXPENSE_ROLLUP_CACHE);
  clearCache("realizedByMonth");

  return {
    ok: true,
    completedSteps: completed,
    durationMs: Date.now() - startedAt,
    projectCount,
  };
}
