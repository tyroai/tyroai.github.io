import { downloadCsv, downloadXlsx, iso, TODAY } from "./common.js"
import { PAY_STATES } from "@/state/index.js"

const LIRA = '#,##0.00 "₺"', OUT = { date: { get: (r) => iso(r.date), width: 12 }, biz: { width: 30 }, state: { get: (r) => PAY_STATES[r.state].label, width: 12 }, gross: { format: LIRA, width: 15 }, net: { format: LIRA, width: 15 }, vat: { format: LIRA, width: 13 } }
/** Ekranda açık sütunlar, ekrandaki sırayla iner. kind: "xlsx" | "csv" */
export function paymentsFile(kind, columns, rows, name = "tahsilat") {
  const cols = columns.map((c) => ({ title: c.title, key: c.key, width: 16, ...OUT[c.key] })), file = `${name}-${iso(TODAY)}`
  return kind === "csv" ? downloadCsv(file, cols, rows) : downloadXlsx(file, [{ name: "Tahsilat", columns: cols, rows }])
}
