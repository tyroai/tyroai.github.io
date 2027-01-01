import { formatNumber } from "@/freight/lib/format"
import { MISSING, fmtMmt, fmtPct, toMmt } from "../exportSales/format"
import { isNum, pctChange } from "../exportSales/numeric"
import { destinationLabel } from "./names"

const PCT = "cbot.exportInspections.pct"

export function destColumns(t, basis = "week") {
  const week = basis === "week"
  return [
    { key: "rank", label: t("cbot.exportInspections.col.rank") },
    { key: "dest", label: t("cbot.exportInspections.col.destination"), term: "inspDestination" },
    ...(week
      ? [
          { key: "current", label: t("cbot.exportInspections.col.thisWeek") },
          { key: "lastWeek", label: t("cbot.exportInspections.col.lastWeek") },
          { key: "lastYear", label: t("cbot.exportInspections.col.lastYear") },
        ]
      : [
          { key: "current", label: t("cbot.exportInspections.col.mytd"), term: "inspMytd" },
          { key: "lastYear", label: t("cbot.exportInspections.col.prevMytd"), term: "inspMytd" },
          { key: "vs", label: t("cbot.exportInspections.col.vsMytd"), term: "inspMytdChange" },
        ]),
    { key: "avg5", label: t("cbot.exportInspections.col.avg5"), term: "inspAvg" },
    { key: "share", label: t("cbot.exportInspections.col.share"), term: "inspShare" },
  ]
}

const share = (v, t) => (isNum(v) ? t(PCT, { v: formatNumber(v, 1) }) : MISSING)

function cells(rank, label, r, t, basis) {
  const middle =
    basis === "week"
      ? [fmtMmt(r.current), fmtMmt(r.lastWeek), fmtMmt(r.lastYear)]
      : [fmtMmt(r.current), fmtMmt(r.lastYear), fmtPct(pctChange(r.current, r.lastYear), t, PCT)]
  return [rank, label, ...middle, fmtMmt(r.avg5), share(r.share, t)]
}

export function destCells(ranking, t) {
  const rows = ranking.rows.map((r, i) => cells(String(i + 1), destinationLabel(r.name), r, t, ranking.basis))
  rows.push(cells("", t("cbot.exportInspections.dest.unknown"), ranking.unknown, t, ranking.basis))
  rows.push(cells("", t("cbot.exportInspections.dest.total"), ranking.total, t, ranking.basis))
  return rows
}

export function destBars(ranking, limit = 10, unknownLabel = "") {
  const bar = (name, r) => ({ name, current: toMmt(r.current), lastYear: toMmt(r.lastYear), avg5: toMmt(r.avg5) })
  const top = ranking.rows.filter((r) => r.current > 0).slice(0, limit).map((r) => bar(destinationLabel(r.name), r))
  return ranking.unknown.current > 0 ? [...top, bar(unknownLabel, ranking.unknown)] : top
}

export function destSummary({ data, label, format, limit = 3 }) {
  const top = data
    .filter((d) => isNum(d.current))
    .slice(0, limit)
    .map((d) => `${d.name} ${format(d.current)}`)
  return top.length ? `${label}: ${top.join("; ")}` : ""
}
