/**
 * Proje ve gemi bazlı ERP entity'leri (PK_Entity, TRYAI*) — ortak çekirdek.
 *
 * Eski zincirler (proje → gemi planı → gemi kartı, envanter boyutu → dağıtım →
 * gider satırı → fiş başlığı, fatura satırı → sipariş başlığı) ERP'de tek view'a
 * indi. Bu klasör o entity'leri okur ve satırları ESKİ biçime çevirir: sayfalar,
 * seçiciler ve hesap kuralları bu yüzden hiç değişmedi.
 *
 * Güvence: yeni entity'ye yetkisi olmayan ya da ERP'de henüz dağıtılmamış bir
 * ortamda istek düşerse aynı iş eski yoldan yapılır (`withLegacyFallback`).
 * Ayrıntı: docs/integrations/dataverse.md.
 */
import type { DataverseClient } from "../client"
import type { ODataQuery } from "../odata"
import { listAllByInChunked } from "../refreshAll"

export { V2, started, withLegacyFallback } from "./entities"

const FV = "@OData.Community.Display.V1.FormattedValue"

/** Trader alanı proje tablosundan dış birleşmeyle geliyor; trader'a göre tek
 *  sorgu fatura ve gerçekleşen giderde yavaş (canlıda 25-120 sn). Proje
 *  listesiyle gruplar hâlinde sormak hızlı (50 projede 2-8 sn). */
export function byProjects<T = Record<string, unknown>>(
  client: DataverseClient,
  entitySet: string,
  projids: string[],
  extraFilter?: string,
  query: Omit<ODataQuery, "$filter"> = {},
): Promise<{ value: T[] }> {
  return byIds<T>(client, entitySet, "mserp_projid", projids, extraFilter, query)
}

/** Kimlik listesiyle gruplar hâlinde sorgu (boş listede istek atılmaz). */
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

/** Bir alanı (ve varsa görünen ad notunu) başka bir adla kopyalar. */
export function copyField(
  out: Record<string, unknown>,
  src: Record<string, unknown>,
  from: string,
  to: string = from,
): void {
  if (from in src) out[to] = src[from]
  if (`${from}${FV}` in src) out[`${to}${FV}`] = src[`${from}${FV}`]
}

/** Verilen alan listesini (eski kolon sırası) yeni satırdan kurar. */
export function pick(
  src: Record<string, unknown>,
  fields: readonly string[],
  rename: Readonly<Record<string, string>> = {},
): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const f of fields) copyField(out, src, rename[f] ?? f, f)
  return out
}
