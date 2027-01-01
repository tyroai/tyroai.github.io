import { formatDate } from "@/freight/lib/format"
import { COLUMN_TERM } from "./terms"

export function windowLabel(stats, years, fmt, t) {
  const w = stats.groups[0]?.[`y${years}`]
  return w?.complete ? t("cbot.cot.hist.years", { n: years }) : t("cbot.cot.hist.avail", { n: fmt.one(Math.min(years, stats.years ?? 0)) })
}

const dateOf = (point) => (point ? formatDate(point.date) : "—")

export function buildHistoryTable(stats, fmt, t) {
  const right = { align: "right" }
  const y5 = windowLabel(stats, 5, fmt, t)
  const y10 = windowLabel(stats, 10, fmt, t)
  const columns = [
    { key: "group", label: t("cbot.cot.col.group") },
    { key: "net", label: t("cbot.cot.col.net"), term: COLUMN_TERM.net, ...right },
    { key: "avg5", label: t("cbot.cot.hist.avg", { window: y5 }), ...right },
    { key: "avg10", label: t("cbot.cot.hist.avg", { window: y10 }), ...right },
    { key: "min", label: t("cbot.cot.hist.min", { window: y10 }), ...right },
    { key: "minDate", label: t("cbot.cot.hist.minDate"), ...right },
    { key: "max", label: t("cbot.cot.hist.max", { window: y10 }), ...right },
    { key: "maxDate", label: t("cbot.cot.hist.maxDate"), ...right },
  ]
  const rows = stats.groups.map((g) => [
    t(`cbot.cot.group.${g.id}`),
    fmt.int(g.net),
    fmt.int(g.y5.avg),
    fmt.int(g.y10.avg),
    fmt.int(g.y10.min?.value),
    dateOf(g.y10.min),
    fmt.int(g.y10.max?.value),
    dateOf(g.y10.max),
  ])
  return { columns, rows, ids: stats.groups.map((g) => g.id) }
}

export function coverageNote(stats, fmt, t) {
  const w = stats.groups[0]?.y10
  if (!w) return null
  return w.complete
    ? t("cbot.cot.hist.noteFull", { weeks: fmt.int(w.weeks), from: formatDate(stats.from) })
    : t("cbot.cot.hist.noteShort", { n: fmt.one(stats.years), from: formatDate(stats.from) })
}
