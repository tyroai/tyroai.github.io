/**
 * Tahmini gider entity'si (TRYAIProjEstExpenseEntity) → eski tahmini gider
 * satırları. Satır projeye eskisi gibi İKİ bağdan biriyle bağlı (plan satırı
 * `mserp_tryplanprojectid`, başlık `mserp_etgtryprojid`) ve entity ikisini de
 * taşıyor; `reconcileEstimatedExpense` hangisinin dolu olduğuna bakar. Masraf
 * adı satırda geliyor, ad önbelleğine yazılır.
 */
import type { DataverseClient } from "../client"
import { getDataverseClient } from "../index"
import { primeExpenseNames } from "../expenseNames"
import { V2, byProjects, str, withLegacyFallback } from "./core"

const SELECT = [
  "mserp_projid",
  "mserp_etgtryprojid",
  "mserp_tryplanprojectid",
  "mserp_tryexpensetype",
  "mserp_expamountusdd",
  "mserp_expensename",
].join(",")

/** Tahmini gider satırları: trader'a göre tek istek; trader alanı taşımayan
 *  alt proje satırları ayrıca proje listesiyle istenir. */
export async function fetchEstimateRows(
  client: DataverseClient,
  traderFilter: string,
  scope: ReadonlySet<string>,
  subProjectIds: string[],
): Promise<Record<string, unknown>[]> {
  const [byTrader, bySub] = await Promise.all([
    client.listAll<Record<string, unknown>>(V2.estimate, { $filter: traderFilter, $select: SELECT }),
    byProjects(client, V2.estimate, subProjectIds, undefined, { $select: SELECT }),
  ])
  // Alt proje satırı iki istekte birden gelebilir; o yüzden yalnız ikincisinden.
  const subs = new Set(subProjectIds)
  const out = byTrader.value.filter((r) => {
    const p = str(r, "mserp_projid")
    return scope.has(p) && !subs.has(p)
  })
  out.push(...bySub.value)
  rememberNames(out)
  return out
}

/** Tek projenin satırları (Sefer Takibi detayı). */
export async function fetchProjectEstimateRows(
  client: DataverseClient,
  projectNo: string,
): Promise<Record<string, unknown>[]> {
  const res = await byProjects(client, V2.estimate, [projectNo], undefined, { $select: SELECT })
  rememberNames(res.value)
  return res.value
}

type Row = Record<string, unknown>

/** Sefer Takibi detayı: projenin plan ve başlık bağlı satırları tek istekte;
 *  düşerse eski entity'den iki istek (`legacy`). */
export function projectEstimateSplit(
  projectNo: string,
  legacy: (projectNo: string) => Promise<{ plan: Row[]; header: Row[] }>,
): Promise<{ plan: Row[]; header: Row[] }> {
  return withLegacyFallback(
    "tahmini gider (proje)",
    async () => {
      const rows = await fetchProjectEstimateRows(getDataverseClient(), projectNo)
      return {
        plan: rows.filter((r) => str(r, "mserp_tryplanprojectid") === projectNo),
        header: rows.filter((r) => str(r, "mserp_etgtryprojid") === projectNo),
      }
    },
    () => legacy(projectNo),
    // Aynı satırlar (ölçüldü); eski yol tek projede 1-2 sn.
    4000,
  )
}

function rememberNames(rows: Record<string, unknown>[]): void {
  primeExpenseNames(rows.map((r) => ({ code: str(r, "mserp_tryexpensetype"), name: str(r, "mserp_expensename") })))
}
