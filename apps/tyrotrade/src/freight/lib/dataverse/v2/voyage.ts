import type { DataverseClient } from "../client"
import { PROJECT_COLUMNS, SHIP_COLUMNS, VESSEL_TABLE_COLUMNS } from "../columnOrder"
import { V2, num, pick, str } from "./core"

const SHIP_ID = "mserp_dmoaiprojectshiprelationentityid"
const OLD_SHIP_SET = "mserp_dmoaiprojectshiprelationentities"

const SHIP_RENAME: Readonly<Record<string, string>> = {
  mserp_dmoprojectsegment: "mserp_shipdmoprojectsegment",
  mserp_dmoexpenseprojecttype: "mserp_shipdmoexpenseprojecttype",
}

export async function fetchVoyages(
  client: DataverseClient,
  filter: string,
): Promise<Record<string, unknown>[]> {
  const res = await client.listAll<Record<string, unknown>>(V2.voyage, { $filter: filter })
  return res.value
}

export async function fetchShipRowIds(client: DataverseClient): Promise<Map<string, string>> {
  try {
    const res = await client.listAll<Record<string, unknown>>(OLD_SHIP_SET, {
      $select: `${SHIP_ID},mserp_dmoshipprojid`,
    })
    const out = new Map<string, string>()
    for (const r of res.value) {
      const p = str(r, "mserp_dmoshipprojid")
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

export function toShipRow(
  v: Record<string, unknown>,
  ids: Map<string, string>,
): Record<string, unknown> | null {
  const projId = str(v, "mserp_dmoshipprojid")
  if (!projId) return null
  const row = pick(v, SHIP_COLUMNS.filter((c) => c !== SHIP_ID), SHIP_RENAME)
  row.mserp_vesselname = v.mserp_vesselname ?? null
  row.mserp_imonumber = v.mserp_imonumber ?? null
  const id = ids.get(projId)
  if (id) row[SHIP_ID] = id
  return row
}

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
