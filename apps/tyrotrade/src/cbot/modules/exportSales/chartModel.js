import { MISSING } from "./format"
import { isNum } from "./numeric"

export const CHART_METRICS = ["netSales", "exports", "outstanding", "accumulated", "commitments"]

export const AXIS = { tickLine: false, axisLine: false }

export const legendItems = (lines) => lines.map((l) => ({ label: l.label, color: l.token, kind: l.kind }))

export function lineSummary({ data, lines, format, weekText }) {
  const last = [...data].reverse().find((d) => isNum(d.current))
  if (!last) return ""
  const values = lines.map((l) => `${l.label}: ${isNum(last[l.key]) ? format(last[l.key]) : MISSING}`)
  return `${weekText(last.week)}, ${values.join("; ")}`
}
