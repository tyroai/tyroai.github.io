import { fetchAllFxRates } from "@/freight/lib/finance/liveFx"
import { FX_CACHE_KEY, setLiveFxRates } from "@/freight/lib/finance/fxRates"
import { clearCache, writeCache } from "@/freight/lib/storage/entityCache"
import { getDataverseClient } from "../index"
import {
  BUDGET_COLUMNS,
  PROJECT_LINE_COLUMNS,
  SHIP_COLUMNS,
  SUB_PROJECT_COLUMNS,
  SUB_PROJECT_DETAIL_COLUMNS,
} from "../columnOrder"
import {
  ACTUAL_EXPENSE_ROLLUP_CACHE,
  ENTITY_SETS,
  ESTIMATED_EXPENSE_AGGREGATE_CACHE,
  FINANCING_PURCH_IDS_CACHE,
  FINANCING_SALES_IDS_CACHE,
  MAIN_TRADER_ID,
  PROJECTS_FILTER,
  reconcileEstimatedExpense,
  refreshAllEntities,
  type RefreshProgress,
  type RefreshResult,
} from "../refreshAll"
import { SEGMENT_BUDGET_BY_MONTH_CACHE, aggregateSegmentBudgetByMonth } from "../segmentBudget"
import { REALIZED_BY_MONTH_CACHE, REALIZED_BY_MONTH_SCOPE_CACHE, bucketRealizedByMonth } from "../realizedByMonth"
import { V2, byIds, started, str, withLegacyFallback } from "./core"
import { fetchEstimateRows } from "./estimate"
import { fetchInvoiceLines, realizedAggregate, realizedSide } from "./invoiceLines"
import { fetchShipRowIds, fetchVoyages, toProjectRow, toShipRow, toVesselRows } from "./voyage"

const TOTAL_STEPS = 13

type Row = Record<string, unknown>

function save(key: string, value: unknown[], withCount = true): void {
  writeCache(key, {
    fetchedAt: new Date().toISOString(),
    value: value as Row[],
    ...(withCount ? { totalCount: value.length } : {}),
  })
}

async function refreshV2(onProgress?: (p: RefreshProgress) => void): Promise<RefreshResult> {
  const startedAt = Date.now()
  const client = getDataverseClient()
  const completed: string[] = []
  const done = (label: string) => {
    completed.push(label)
    onProgress?.({ step: completed.length, totalSteps: TOTAL_STEPS, label })
  }
  const trader = `mserp_maintraderid eq '${MAIN_TRADER_ID}'`
  onProgress?.({ step: 0, totalSteps: TOTAL_STEPS, label: "Projeler" })

  const fx = started(fetchAllFxRates().then((rates) => {
    if (Object.keys(rates).length > 0) {
      setLiveFxRates(rates)
      writeCache(FX_CACHE_KEY, { fetchedAt: new Date().toISOString(), value: [rates as unknown as Row] })
    }
    done("Döviz Kurları")
  }))
  const budget = started(client
    .listAll<Row>("mserp_dmoaiprojectbudgetlineentities", { $select: BUDGET_COLUMNS.join(",") })
    .then((res) => {
      writeCache(SEGMENT_BUDGET_BY_MONTH_CACHE, {
        fetchedAt: new Date().toISOString(),
        value: aggregateSegmentBudgetByMonth(res.value),
      })
      done("Bütçe Toplamları")
    }))
  const voyagesP = started(fetchVoyages(client, PROJECTS_FILTER))
  const shipIdsP = started(fetchShipRowIds(client))
  const linesP = started(client.listAll<Row>(V2.projectLine, { $filter: trader, $select: PROJECT_LINE_COLUMNS.join(",") }))
  const subsP = started(
    client.listAll<Row>(V2.subProject, {
      $filter: `${trader} and mserp_dlvmodeid eq 'Gemi'`,
      $select: SUB_PROJECT_COLUMNS.join(","),
    }),
  )

  const voyages = await voyagesP
  const projids = voyages.map((v) => str(v, "mserp_projid")).filter(Boolean)
  const parents = new Set(projids)
  save(ENTITY_SETS.projects, voyages.map(toProjectRow))
  done("Projeler")

  const subs = (await subsP).value.filter((s) => parents.has(str(s, "mserp_projid")))
  save(ENTITY_SETS.subProject, subs)
  done("Alt Projeler")
  const subIds = [...new Set(subs.map((s) => str(s, "mserp_subprojectid")).filter(Boolean))]
  const scope = new Set([...projids, ...subIds])
  const scopeIds = [...scope]

  const invoicesP = started(fetchInvoiceLines(client, scopeIds))
  const estimateP = started(fetchEstimateRows(client, trader, scope, subIds))
  const subDetailsP = started(
    byIds<Row>(client, V2.subProjectDetail, "mserp_subprojectid", subIds, undefined, {
      $select: SUB_PROJECT_DETAIL_COLUMNS.join(","),
    }),
  )
  const subShipsP = started(
    byIds<Row>(client, ENTITY_SETS.ship, "mserp_dmoshipprojid", subIds, undefined, {
      $select: SHIP_COLUMNS.join(","),
    }),
  )

  save(
    ENTITY_SETS.lines,
    (await linesP).value.filter((l) => parents.has(str(l, "mserp_projid"))),
  )
  done("Proje Satırları")

  save(ENTITY_SETS.subProjectDetail, (await subDetailsP).value)
  done("Alt Proje Satırları")

  const shipIds = await shipIdsP
  const ships = voyages.map((v) => toShipRow(v, shipIds)).filter((r): r is Row => r !== null)
  ships.push(...(await subShipsP).value)
  save(ENTITY_SETS.ship, ships)
  done("Gemi Planı")
  save(ENTITY_SETS.vesselTable, toVesselRows(voyages))
  done("Gemi Bilgileri")

  const estimates = await estimateP
  save(ESTIMATED_EXPENSE_AGGREGATE_CACHE, reconcileEstimatedExpense(estimates, estimates))
  done("Tahmini Gider Toplamı")

  const lines = await invoicesP
  const sales = realizedSide(lines, "sales")
  const purchase = realizedSide(lines, "purchase")
  save(FINANCING_SALES_IDS_CACHE, sales.financingIds, false)
  done("Gerçekleşen Satış")
  save(FINANCING_PURCH_IDS_CACHE, purchase.financingIds, false)
  done("Gerçekleşen Satınalma")
  save("salesAggregateByProject", realizedAggregate(sales.rows, "sales"), false)
  done("Satış Toplamları")
  save("purchaseAggregateByProject", realizedAggregate(purchase.rows, "purchase"), false)
  done("Satınalma Toplamları")

  await Promise.all([fx, budget])

  const at = new Date().toISOString()
  writeCache(REALIZED_BY_MONTH_CACHE, { fetchedAt: at, value: bucketRealizedByMonth(sales.rows, purchase.rows) })
  writeCache(REALIZED_BY_MONTH_SCOPE_CACHE, { fetchedAt: at, value: scopeIds })
  clearCache(ACTUAL_EXPENSE_ROLLUP_CACHE)

  return {
    ok: true,
    completedSteps: completed,
    durationMs: Date.now() - startedAt,
    projectCount: voyages.length,
  }
}

export function refreshMirror(onProgress?: (p: RefreshProgress) => void): Promise<RefreshResult> {
  return withLegacyFallback(
    "ayna yenilemesi",
    () => refreshV2(onProgress),
    () => refreshAllEntities(onProgress),
  )
}
