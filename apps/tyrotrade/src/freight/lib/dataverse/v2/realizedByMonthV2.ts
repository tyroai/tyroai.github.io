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
    6000,
  )
}
