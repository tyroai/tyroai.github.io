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

/** Gösterge → terim ipucu kimliği (`cbot.term.<id>`); gelecek yılın satırları aynı açıklamayı taşır. */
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

/** Tablo başlıkları; tarihli olanlar ekranda ikinci satırda tarihini, jargonlu olanlar `term` kimliğini taşır. */
export function salesColumns(snapshot, t) {
  return [
    { key: "metric", label: t("cbot.exportSales.col.metric") },
    { key: "now", label: t("cbot.exportSales.col.thisWeek"), date: snapshot.date },
    { key: "previous", label: t("cbot.exportSales.col.lastWeek"), date: snapshot.previousDate },
    { key: "lastYear", label: t("cbot.exportSales.col.lastYear"), date: snapshot.lastYearDate },
    { key: "vsWeek", label: t("cbot.exportSales.col.vsWeek") },
    { key: "vsYear", label: t("cbot.exportSales.col.vsYear") },
    { key: "avg3", label: t("cbot.exportSales.col.avg3"), term: "salesAvg" },
    { key: "avg5", label: t("cbot.exportSales.col.avg5"), term: "salesAvg" },
  ]
}

/** Ekran ve PNG aynı hücreleri kullanır: iki yüzeyin rakamı ayrışmasın. Satır: `{ id, cells }`. */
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
          fmtVol(m.avg3),
          fmtVol(m.avg5),
        ],
      })),
  }))
}

/** PNG tablosu: grup başlığı satırın önüne eklenir (kanvasta birleşik hücre yok). */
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
