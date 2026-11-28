/**
 * Sefer entity'si (TRYAIVoyageEntity) → eski proje, gemi planı ve gemi kartı
 * satırları. Proje başına tek satır: proje + gemi planı + gemi kartı.
 *
 * Gemi planının KAYDI eski entity'de kalır (`writeClient.ts`, yalnız PATCH):
 * yeni entity salt okunur ve kaydın kimliğini taşımaz. Düzenleme penceresi
 * kaydı bu kimlikle bulduğu için kimlikler eski entity'den tek istekle alınıp
 * gemi planı satırına eklenir.
 */
import type { DataverseClient } from "../client"
import { PROJECT_COLUMNS, SHIP_COLUMNS, VESSEL_TABLE_COLUMNS } from "../columnOrder"
import { V2, num, pick, str } from "./core"

const SHIP_ID = "mserp_tryaiprojectshiprelationentityid"
const OLD_SHIP_SET = "mserp_tryaiprojectshiprelationentities"

/** Sefer entity'sinde proje ile gemi planı aynı satırda; aynı adlı iki alan
 *  çakışmasın diye gemi planınınkiler `ship` önekiyle geliyor. */
const SHIP_RENAME: Readonly<Record<string, string>> = {
  mserp_tryprojectsegment: "mserp_shiptryprojectsegment",
  mserp_tryexpenseprojecttype: "mserp_shiptryexpenseprojecttype",
}

export async function fetchVoyages(
  client: DataverseClient,
  filter: string,
): Promise<Record<string, unknown>[]> {
  const res = await client.listAll<Record<string, unknown>>(V2.voyage, { $filter: filter })
  return res.value
}

/** Gemi planı kayıtlarının kimliği (düzenleme için). Düşerse boş döner: liste
 *  ve hesaplar çalışmaya devam eder, yalnız düzenleme kaydedemez. */
export async function fetchShipRowIds(client: DataverseClient): Promise<Map<string, string>> {
  try {
    const res = await client.listAll<Record<string, unknown>>(OLD_SHIP_SET, {
      $select: `${SHIP_ID},mserp_tryshipprojid`,
    })
    const out = new Map<string, string>()
    for (const r of res.value) {
      const p = str(r, "mserp_tryshipprojid")
      if (p && !out.has(p)) out.set(p, str(r, SHIP_ID))
    }
    return out
  } catch (err) {
    console.warn("[freight-v2] gemi planı kimlikleri alınamadı — düzenleme kaydedemez", err)
    return new Map()
  }
}

export function toProjectRow(v: Record<string, unknown>): Record<string, unknown> {
  return pick(v, PROJECT_COLUMNS)
}

/** Gemi planı olmayan projede `null`. */
export function toShipRow(
  v: Record<string, unknown>,
  ids: Map<string, string>,
): Record<string, unknown> | null {
  const projId = str(v, "mserp_tryshipprojid")
  if (!projId) return null
  const row = pick(v, SHIP_COLUMNS.filter((c) => c !== SHIP_ID), SHIP_RENAME)
  row.mserp_vesselname = v.mserp_vesselname ?? null
  row.mserp_imonumber = v.mserp_imonumber ?? null
  const id = ids.get(projId)
  if (id) row[SHIP_ID] = id
  return row
}

/** Gemi kartı aynası (Veri Yönetimi sekmesi): seferlerde geçen gemiler. */
export function toVesselRows(voyages: Record<string, unknown>[]): Record<string, unknown>[] {
  const seen = new Map<number, Record<string, unknown>>()
  for (const v of voyages) {
    const recid = num(v.mserp_vessel)
    if (!recid || seen.has(recid)) continue
    const row: Record<string, unknown> = {}
    const src: Record<string, unknown> = { ...v, mserp_vesseltable_recid: recid }
    for (const c of VESSEL_TABLE_COLUMNS) row[c] = src[c] ?? null
    seen.set(recid, row)
  }
  return [...seen.values()]
}
