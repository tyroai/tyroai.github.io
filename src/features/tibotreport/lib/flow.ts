import type { ReportDoc } from "./doc"
import type { Pick } from "./insights"
import { monthOf, type Range } from "./period"

export interface Flow {
  in: number
  out: number
}

export function flowByMonth({ base, today, cols }: ReportDoc, rows: number[]): Flow[] {
  const months = Array.from({ length: monthOf(base, today) + 1 }, () => ({ in: 0, out: 0 }))
  for (const i of rows) {
    months[monthOf(base, cols.day[i])].in++
    if (cols.done[i] >= 0 && cols.done[i] <= today) months[monthOf(base, cols.done[i])].out++
  }
  return months
}

export function flowIn({ cols }: ReportDoc, rows: number[], { from, to }: Range): Flow {
  const inside = (day: number) => day >= from && day <= to
  return {
    in: rows.filter((i) => inside(cols.day[i])).length,
    out: rows.filter((i) => inside(cols.done[i])).length,
  }
}

export const flowPick = (t: (key: string) => string, side: "in" | "out", range?: Range): Pick => ({
  kind: "set",
  id: `flow-${side}`,
  label: t(`tibotReport.flow.${side}`),
  by: side === "out" ? "done" : undefined,
  range,
})
