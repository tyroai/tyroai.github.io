// Kararların Trade'in kendi tablolarına yazılışı: Vessel Ops ve Overview aynı anda aynı şeyi göstersin.
// Ham hâl saklı durur, geri alınca satır birebir eski değerine döner.
import { readCache, writeCache } from "@/freight/lib/storage/entityCache"
import { getTable } from "@/lib/fixtures/demoData"
import { tradeWorld } from "@/lib/fixtures/demoTrade"
import { rowPatch } from "@/lib/fixtures/fleet"
import { EXPENSES } from "@/lib/fixtures/world"

const SHIPS = "mserp_dmoaiprojectshiprelationentities"
const TABLES = ["mserp_dmoaivoyageentities", SHIPS, "mserp_extdmoprojecttableentities"]
const COSTS = "mserp_dmoaiprojestexpenseentities", COST_CACHE = "estimatedExpenseAggregateByProject"
const FREIGHT = EXPENSES.freight[0]
const round = (v) => Math.round(v * 100) / 100

export function mirror(d) {
  const wants = new Map()
  for (const { row, base, meta } of tradeWorld().leaves) {
    if (!meta.call) continue
    const want = { ...base, ...rowPatch(meta.ship, d) }
    wants.set(meta.projid, want)
    Object.assign(row, want)
    for (const t of TABLES) for (const r of getTable(t) ?? []) if (r.mserp_projid === meta.projid) Object.assign(r, want)
    if (meta.call.offers) freight(meta.projid, round(meta.freight + (d.vessel?.[meta.ship]?.delta ?? 0)))
  }
  cached(wants)
}

/** Ekranların okuduğu önbellek: yalnız farklı satır varsa yazılır. (Kaynağın `patchCachedRow`u biçimli değeri siliyor.) */
function cached(wants) {
  const c = readCache(SHIPS)
  let hit = false
  const value = c?.value.map((r) => {
    const want = wants.get(r.mserp_dmoshipprojid)
    const diff = Object.entries(want ?? {}).filter(([k, v]) => k.split("@")[0] in r && r[k] !== v)
    if (!diff.length) return r
    hit = true
    return { ...r, ...Object.fromEntries(diff) }
  })
  if (hit) writeCache(SHIPS, { ...c, value })
}

function freight(no, usd) {
  for (const r of getTable(COSTS) ?? []) if (r.mserp_projid === no && r.mserp_dmoexpensetype === FREIGHT) r.mserp_expamountusdd = usd
  const c = readCache(COST_CACHE)
  if (c?.value.some((r) => r.projectNo === no && r.expenseTypeCode === FREIGHT && r.totalUnitUsd !== usd))
    writeCache(COST_CACHE, { ...c, value: c.value.map((r) => (r.projectNo === no && r.expenseTypeCode === FREIGHT ? { ...r, totalUnitUsd: usd } : r)) })
}
