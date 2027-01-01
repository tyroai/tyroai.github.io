import { formatDate } from "@/freight/lib/format"
import { fmtPct, fmtVol } from "./format"
import { myLabel, pctChange } from "./numeric"

export const METRIC_KEY = {
  netSales: "cbot.exportSales.metric.netSales",
  exports: "cbot.exportSales.metric.exports",
  outstanding: "cbot.exportSales.metric.outstanding",
  accumulated: "cbot.exportSales.metric.accumulated",
  commitments: "cbot.exportSales.metric.commitments",
  nextNetSales: "cbot.exportSales.metric.netSales",
  nextOutstanding: "cbot.exportSales.metric.outstanding",
}

export const METRIC_TERM = {
  netSales: "salesNetSales",
  exports: "salesExports",
  outstanding: "salesOutstanding",
  accumulated: "salesAccumulated",
  commitments: "salesCommitments",
  nextNetSales: "salesNetSales",
  nextOutstanding: "salesOutstanding",
}
const GROUP_KEY = { current: "cbot.exportSales.group.current", next: "cbot.exportSales.group.next" }
const GROUP_TERM = { current: "salesMy", next: "salesNewCrop" }

export function salesColumns(snapshot, t) {
  return [
    { key: "metric", label: t("cbot.exportSales.col.metric") },
    { key: "now", label: t("cbot.exportSales.col.thisWeek"), date: snapshot.date },
    { key: "previous", label: t("cbot.exportSales.col.lastWeek"), date: snapshot.previousDate },
    { key: "lastYear", label: t("cbot.exportSales.col.lastYear"), date: snapshot.lastYearDate },
    { key: "vsWeek", label: t("cbot.exportSales.col.vsWeek") },
    { key: "vsYear", label: t("cbot.exportSales.col.vsYear") },
    { key: "avg5", label: t("cbot.exportSales.col.avg5"), term: "salesAvg" },
    { key: "avg10", label: t("cbot.exportSales.col.avg10", { n: histYears(snapshot) }), term: "salesRange" },
    { key: "min10", label: t("cbot.exportSales.col.min10", { n: histYears(snapshot) }), term: "salesRange" },
    { key: "max10", label: t("cbot.exportSales.col.max10", { n: histYears(snapshot) }), term: "salesRange" },
  ]
}

export const histYears = (snapshot) => Math.max(0, ...(snapshot.metrics ?? []).map((m) => m.hist?.n ?? 0))

export function salesGroups(snapshot, t) {
  const pct = (v) => fmtPct(v, t, "cbot.exportSales.pct")
  return ["current", "next"].map((group) => ({
    group,
    term: GROUP_TERM[group],
    label: t(GROUP_KEY[group], { my: myLabel(snapshot.my + (group === "next" ? 1 : 0)) }),
    rows: snapshot.metrics
      .filter((m) => m.group === group)
      .map((m) => ({
        id: m.id,
        cells: [
          t(METRIC_KEY[m.id]),
          fmtVol(m.now),
          fmtVol(m.previous),
          fmtVol(m.lastYear),
          pct(pctChange(m.now, m.previous)),
          pct(pctChange(m.now, m.lastYear)),
          fmtVol(m.avg5),
          fmtVol(m.hist.avg),
          fmtVol(m.hist.min),
          fmtVol(m.hist.max),
        ],
      })),
  }))
}

export function salesPngTable(columns, groups) {
  return {
    columns: columns.map((c, i) => ({ label: c.label, align: i ? "right" : undefined })),
    rows: groups.flatMap((g) => g.rows.map(({ cells }) => [`${g.label} · ${cells[0]}`, ...cells.slice(1)])),
  }
}

export const salesDateLine = (snapshot, t) =>
  [
    `${t("cbot.exportSales.col.thisWeek")} ${formatDate(snapshot.date)}`,
    snapshot.previousDate ? `${t("cbot.exportSales.col.lastWeek")} ${formatDate(snapshot.previousDate)}` : null,
    snapshot.lastYearDate ? `${t("cbot.exportSales.col.lastYear")} ${formatDate(snapshot.lastYearDate)}` : null,
  ]
    .filter(Boolean)
    .join(" · ")
