/**
 * E.M Bakış'ın aylık gerçekleşen tablosu — fatura satırı entity'sinden.
 * Eski yol satış, alım ve iki tarafın işaretli siparişleri için dört ayrı
 * sorgu atıyordu; burada tek entity, kurallar aynı (`realizedSide` +
 * `bucketRealizedByMonth`).
 */
import type { DataverseClient } from "../client"
import {
  bucketRealizedByMonth,
  fetchRealizedByMonthForProjects,
  type RealizedByMonthRow,
} from "../realizedByMonth"
import { withLegacyFallback } from "./core"
import { fetchInvoiceLines, realizedSide } from "./invoiceLines"

export function fetchRealizedByMonth(
  client: DataverseClient,
  projids: string[],
): Promise<{ rows: RealizedByMonthRow[]; computedProjids: string[] }> {
  const clean = [...new Set(projids.map((p) => p.trim()).filter(Boolean))]
  return withLegacyFallback(
    "aylık gerçekleşen",
    async () => {
      if (clean.length === 0) return { rows: [], computedProjids: [] }
      const lines = await fetchInvoiceLines(client, clean)
      const rows = bucketRealizedByMonth(realizedSide(lines, "sales").rows, realizedSide(lines, "purchase").rows)
      return { rows, computedProjids: clean }
    },
    () => fetchRealizedByMonthForProjects(client, clean),
    // Aynı tablo (ölçüldü). Aynayı yenileme zaten bu tabloyu dolduruyor; bu
    // yol yalnız kapsam dışı bir süzgeçte koşar, eski yol 2-5 sn.
    6000,
  )
}
