import type { DataverseClient } from "../client"
import type { ODataQuery } from "../odata"
import { listAllByInChunked } from "../refreshAll"

export { V2, started, withLegacyFallback } from "./entities"

const FV = "@OData.Community.Display.V1.FormattedValue"

export function byProjects<T = Record<string, unknown>>(
  client: DataverseClient,
  entitySet: string,
  projids: string[],
  extraFilter?: string,
  query: Omit<ODataQuery, "$filter"> = {},
): Promise<{ value: T[] }> {
  return byIds<T>(client, entitySet, "mserp_projid", projids, extraFilter, query)
}

export function byIds<T = Record<string, unknown>>(
  client: DataverseClient,
  entitySet: string,
  field: string,
  ids: string[],
  extraFilter?: string,
  query: Omit<ODataQuery, "$filter"> = {},
): Promise<{ value: T[] }> {
  return listAllByInChunked<T>(client, entitySet, field, ids, query, undefined, extraFilter)
}

export function str(r: Record<string, unknown>, k: string): string {
  const v = r[k]
  return typeof v === "string" ? v.trim() : v == null ? "" : String(v).trim()
}

export function num(v: unknown): number {
  const n = Number(v)
  return Number.isFinite(n) ? n : 0
}

export function copyField(
  out: Record<string, unknown>,
  src: Record<string, unknown>,
  from: string,
  to: string = from,
): void {
  if (from in src) out[to] = src[from]
  if (`${from}${FV}` in src) out[`${to}${FV}`] = src[`${from}${FV}`]
}

export function pick(
  src: Record<string, unknown>,
  fields: readonly string[],
  rename: Readonly<Record<string, string>> = {},
): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const f of fields) copyField(out, src, rename[f] ?? f, f)
  return out
}
