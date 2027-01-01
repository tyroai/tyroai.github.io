import { getDataverseClient } from "../index"
import { withLegacyFallback } from "./core"
import { fetchInvoiceLines, realizedSide } from "./invoiceLines"

export type InvoiceResult = { value: Record<string, unknown>[]; totalCount?: number }

const inflight = new Map<string, Promise<Record<string, unknown>[]>>()

function projectLines(projectNo: string): Promise<Record<string, unknown>[]> {
  const running = inflight.get(projectNo)
  if (running) return running
  const request = fetchInvoiceLines(getDataverseClient(), [projectNo]).finally(() => inflight.delete(projectNo))
  inflight.set(projectNo, request)
  return request
}

export function projectInvoiceRows(
  projectNo: string,
  side: "sales" | "purchase",
  legacy: (projectNo: string) => Promise<InvoiceResult>,
): Promise<InvoiceResult> {
  return withLegacyFallback(
    "fatura satırları (proje)",
    async () => {
      const rows = realizedSide(await projectLines(projectNo), side).rows
      rows.sort((a, b) => String(b.mserp_invoicedate ?? "").localeCompare(String(a.mserp_invoicedate ?? "")))
      return { value: rows, totalCount: rows.length }
    },
    () => legacy(projectNo),
    4000,
  )
}
