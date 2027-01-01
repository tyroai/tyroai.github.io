import { useMemo } from "react"
import { rootsOf } from "./lib/advice"
import type { ReportDoc } from "./lib/doc"
import { flowIn } from "./lib/flow"
import { rowsOf, type Filters } from "./lib/filters"
import { backlogOf, figuresOf, progressOf } from "./lib/insights"
import {
  comparisonOf,
  isDays,
  monthOf,
  monthsIn,
  rangeOf,
  type Against,
  type Period,
} from "./lib/period"
import { plain } from "./lib/signals"
import { backlogAt, monthly, rank, statOf } from "./lib/stats"

/** Bütün sekmelerin rakamları tek yerde: belge, dönem ve filtreden. */
export function useReportModel(doc: ReportDoc, period: Period, filters: Filters, prefer?: Against) {
  const all = useMemo(() => rowsOf(doc, null, filters), [doc, filters])
  return useMemo(() => {
    const { base, today } = doc
    const range = rangeOf(base, today, period)
    const comparison = comparisonOf(base, today, period, prefer)
    const within = ({ from, to }: { from: number; to: number }) =>
      all.filter((i) => doc.cols.day[i] >= from && doc.cols.day[i] <= to)
    const rows = within(range)
    const previous = comparison && within(comparison)
    const stat = statOf(doc, rows)
    const old = previous && statOf(doc, previous)
    const it = new Set(doc.itDepts)
    const hiddenDept = (id: number) => (!filters.it && it.has(id)) || !doc.names.dept[id]
    const skip = plain(doc, hiddenDept)
    return {
      range,
      comparison,
      months: {
        from: monthOf(base, range.from),
        to: monthOf(base, range.to),
        // Ayın yalnız bir kısmı seçili: çubuk soluk boyanır, üstüne ayın tam sayısı yazılmaz.
        part: isDays(period),
      },
      rows,
      previous,
      stat,
      before: old,
      all,
      demand: monthly(doc, all, "demand") as number[],
      figures: figuresOf(
        { ...pickFigures(stat), backlog: backlogAt(doc, all, range.to) },
        comparison && old && { ...pickFigures(old), backlog: backlogAt(doc, all, comparison.to) },
      ),
      topics: rank(doc, rows, previous, "topic"),
      depts: rank(doc, rows, previous, "dept", hiddenDept),
      forms: rank(doc, rows, previous, "form", (id) => id === 0),
      hiddenDept,
      backlog: backlogOf(doc, all),
      flow: flowIn(doc, all, range),
      progress: progressOf(doc, rows, previous),
      span: monthsIn(period),
      plain: skip,
      roots: rootsOf(doc, rows, monthsIn(period), skip),
    }
  }, [doc, period, filters.it, all, prefer])
}

const pickFigures = (s: ReturnType<typeof statOf>) => ({
  speed: s.hours,
  slow: s.slow,
  handed: s.handed,
  reopened: s.reopened,
  happy: s.happy,
})

export type ReportModel = ReturnType<typeof useReportModel>
