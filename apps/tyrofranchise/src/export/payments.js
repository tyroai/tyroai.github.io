import { downloadCsv, downloadXlsx, iso, TODAY } from "./common.js"
import { PAY_STATES } from "@/state/index.js"

const paid = (k) => (r) => (r.state === "iade" ? null : r[k])
const LIRA = '#,##0.00 "₺"', OUT = { date: { get: (r) => iso(r.date), width: 12 }, biz: { width: 30 }, state: { get: (r) => PAY_STATES[r.state].label, width: 12 }, gross: { get: paid("gross"), format: LIRA, width: 15 }, net: { get: paid("net"), format: LIRA, width: 15 }, vat: { get: paid("vat"), format: LIRA, width: 13 } }
const BACK = { title: "İade", key: "back", width: 15, format: LIRA, get: (r) => (r.state === "iade" ? r.gross : null) }
/** Ekranda açık sütunlar, ekrandaki sırayla iner; iadeler kendi sütununda durur ki tutarın toplamı ekrandaki rakam olsun. kind: "xlsx" | "csv" */
export function paymentsFile(kind, columns, rows, name = "tahsilat") {
  const cols = columns.map((c) => ({ title: c.title, key: c.key, width: 16, ...OUT[c.key] })).concat(rows.some((r) => r.state === "iade") ? [BACK] : []), file = `${name}-${iso(TODAY)}`
  return kind === "csv" ? downloadCsv(file, cols, rows) : downloadXlsx(file, [{ name: "Tahsilat", columns: cols, rows }])
}
