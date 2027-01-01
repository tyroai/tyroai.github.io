import { upcomingLeave } from "@/lib/selfServiceAlerts"
import { inYear } from "@/lib/selfServiceModel"
import {
  advanceReport,
  breakdown,
  byCategory,
  expenseReport,
  leaveReport,
  totalsOf,
} from "@/lib/selfServiceReport"
import { totalsList } from "../kinds"

const TOP_TYPES = 3

const TOP_MIX = 5
const allLines = (reports) =>
  reports.flatMap((r) => (r.lines ?? []).map((l) => ({ ...l, report: r.number })))
const PURPOSE = {
  keyOf: (r) => r.purposeKey || r.purpose,
  labelOf: (r) => r.purposeName || r.purpose,
  totalsOf,
}

function moneyFacts(kind, records, part) {
  const report = kind === "expense" ? expenseReport(records) : advanceReport(records)
  let mix = kind === "expense" ? report.byCategory : report.byPurpose
  let mixExcluded = false
  if (!mix.rows.length && records.length) {
    mix = kind === "expense" ? byCategory(allLines(records)) : breakdown(records, PURPOSE)
    mixExcluded = true
  }
  return {
    all: records.length,
    totals: totalsList(part?.totals),
    mix: mix.rows.slice(0, TOP_MIX),
    mixCurrency: mix.currency,
    mixExcluded,
    statuses: report.byStatus.rows,
    statusCurrency: report.byStatus.currency,
  }
}

export function tileFacts(data, summary, year, now = new Date()) {
  return {
    leave: {
      next: upcomingLeave(data?.leaves, now),
      types: leaveReport(data?.leaves, year)
        .byType.rows.filter((r) => r.count)
        .slice(0, TOP_TYPES),
    },
    expense: moneyFacts("expense", inYear(data?.expenses ?? [], year), summary?.expense),
    advance: moneyFacts("advance", inYear(data?.advances ?? [], year), summary?.advance),
  }
}
