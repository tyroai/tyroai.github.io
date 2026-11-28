// ════════════════════════════════════════════════════════════════════════════
// demoWarmup — demo ilk açılışta boş görünmesin
// ────────────────────────────────────────────────────────────────────────────
// Ana Sayfa snapshot'ı yoksa ya da bu aydan değilse, varsayılan tahmin
// (Ömer, ana trader TRD-OGM, 12 ay) bir kez arka planda hesaplanır:
// Satış Tahmini'nin "Hesapla" + "Listeye aktar" adımlarının aynısı, aynı
// kütüphane fonksiyonlarıyla. Sonuç: Ana Sayfa snapshot'ı + Tahmin Listesi planı.
// ════════════════════════════════════════════════════════════════════════════
import {
  fetchTraderDirectory, fetchIntercompanyAccounts, fetchHistoricalAggregatesByTrader,
  fetchForecastCostPrices, fetchForecastBudgets, fetchCustomerMarkets,
} from './dataverseService.js'
import {
  aggregateFromServer, buildTraderProfileFromAggregates, mapToSeries, selectBestFit,
  aggregateByItemid, forecastItemidBatch, reconcileItemForecasts, forecastSkipMonths,
  forecastStartKeyOf, trimFit,
} from './salesForecast.js'
import { buildHomeSnapshot, readHomeSnapshot, writeHomeSnapshot } from './homeSnapshot.js'
import { readFilterState, writeFilterState } from './fcstCache.js'
import { readHistoryBaseline, historyBaselineLabel, applyHistoryWindowToAggMap, applyHistoryWindowToItemRows } from './prefs.js'
import { buildWeeklyPlan, writePlan, buildPriceAmountIndex } from './weeklyPlan.js'
import { buildBudgetIndex, currentFiscalYear, shiftFiscalYear } from './budget.js'

const ANA_TRADER = 'TRD-OGM'
const HORIZON = 12

// Satış Tahmini sayfasındaki gGrp ile aynı (şirket kodu → grup)
function gGrp(code) {
  if (!code) return 'Diğer'
  const c = String(code).toUpperCase()
  if (c.startsWith('TI')) return 'TYRO'
  return c.slice(0, 4) || 'Diğer'
}

/** Snapshot yok ya da önceki bir aydan → ısıtma gerekir */
function needsWarmup() {
  const snap = readHomeSnapshot()
  if (!snap || !snap.fetchedAt) return true
  const a = new Date(snap.fetchedAt)
  const n = new Date()
  return a.getFullYear() !== n.getFullYear() || a.getMonth() !== n.getMonth()
}

async function run() {
  const directory = await fetchTraderDirectory()
  const nameOf = new Map(directory.map((t) => [t.traderid, t.name]))
  const fetchCodes = directory.filter((t) => t.maintraderid === ANA_TRADER).map((t) => t.traderid)
  if (fetchCodes.length === 0) return

  // ── Hesapla (SalesForecastPage.runForecast'in aggregate yolu) ──
  const internalAccounts = await fetchIntercompanyAccounts()
  const agg = await fetchHistoricalAggregatesByTrader(null, fetchCodes, { excludeAccounts: internalAccounts, instant: true })
  const aggMap = aggregateFromServer(agg.monthly)
  const profile = buildTraderProfileFromAggregates(aggMap, agg.products, agg.accounts, agg.companies, gGrp, agg.itemaccounts, { internalAccounts })
  const uniqueProducts = agg.products.length
  const uniqueCustomers = agg.accounts.length
  const uniqueCompanies = agg.companies.length

  const historyBaseline = readHistoryBaseline()
  const series = mapToSeries(applyHistoryWindowToAggMap(aggMap, historyBaseline))
  const itemRows = applyHistoryWindowToItemRows(agg.itemmonth, historyBaseline)
  const lastHistKey = series.keys[series.keys.length - 1] || null
  const fcSkip = forecastSkipMonths(lastHistKey)
  const fitQty = trimFit(selectBestFit(series.qty, HORIZON + fcSkip), fcSkip)

  let itemForecasts = []
  let itemLongTail = null
  let itemReconcile = null
  if (itemRows && itemRows.length > 0) {
    const batch = await forecastItemidBatch(aggregateByItemid(itemRows), HORIZON, { topN: 30 })
    itemForecasts = batch.items
    itemLongTail = batch.longTail
    const best = fitQty?.results?.find((r) => r.id === fitQty.bestId)
    if (best?.forecast) {
      const rec = reconcileItemForecasts(best.forecast, itemForecasts)
      itemForecasts = rec.items
      itemReconcile = { scalingFactor: rec.scalingFactor, residualGap: rec.residualGap }
    }
  }

  const result = {
    series, profile, fitQty, fitValue: null, valueAvailable: false,
    traderCode: ANA_TRADER, traderCodes: fetchCodes, displayCodes: [ANA_TRADER],
    displayNames: [nameOf.get(ANA_TRADER) || null],
    resolvedSubCount: fetchCodes.length,
    subTraders: fetchCodes.map((c) => ({ code: c, name: nameOf.get(c) || c })),
    filterScope: 'ana', anaTraderCodes: [ANA_TRADER],
    horizon: HORIZON, fetchedAt: Date.now(), fromCache: false, recordCount: agg.monthly.length,
    forecastStartKey: forecastStartKeyOf(lastHistKey, fcSkip), forecastSkip: fcSkip,
    uniqueProducts, uniqueCustomers, uniqueCompanies,
    itemForecasts, itemLongTail, itemReconcile,
    historyBaseline, baselineLabel: historyBaselineLabel(historyBaseline),
  }

  // ── Listeye aktar (handleAktarConfirm + handleExportPlan) ──
  let priceIndex = null
  try { priceIndex = buildPriceAmountIndex(await fetchForecastCostPrices(null, fetchCodes)) } catch (_) { /* tutar boş */ }
  let budgetIndex = null
  let marketOf = null
  try {
    const fy = currentFiscalYear()
    const records = await fetchForecastBudgets(null, [fy, shiftFiscalYear(fy, 1)])
    if (records.length > 0) {
      budgetIndex = buildBudgetIndex(records)
      const pids = new Set(records.map((r) => r.itemCode))
      const cariIds = Object.entries(profile.productAccounts || {})
        .filter(([pid]) => pids.has(String(pid)))
        .flatMap(([, arr]) => (arr || []).map((c) => c.id))
      const markets = await fetchCustomerMarkets(null, cariIds)
      marketOf = (id) => markets.get(String(id || '').trim().toUpperCase()) || null
    }
  } catch (_) { /* bütçesiz */ }
  const best = fitQty.results.find((r) => r.id === fitQty.bestId)
  const plan = buildWeeklyPlan(result, { modelLabel: best?.label || '—', priceIndex, budgetIndex, marketOf })
  if (plan && plan.rows.length > 0) writePlan(plan)

  // Satış Tahmini filtresi de aynı seçimle açılsın (kullanıcı seçimi varsa dokunma)
  if (!readFilterState()) writeFilterState({ fcstTrader: [], fcstAnaTrader: [ANA_TRADER], fcstHorizon: HORIZON })

  writeHomeSnapshot(buildHomeSnapshot({ result, uniqueProducts, uniqueCustomers, uniqueCompanies }))
}

/** Gerekirse ısıt; hata uygulamayı durdurmaz */
export async function warmupDemo() {
  if (!needsWarmup()) return
  try {
    await run()
  } catch (e) {
    console.warn('[Demo] varsayılan tahmin hazırlanamadı:', e)
  }
}
