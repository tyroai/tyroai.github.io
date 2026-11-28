import { formatDate } from "@/freight/lib/format"
import { fmtPct, fmtVol } from "../exportSales/format"
import { pctChange } from "../exportSales/numeric"

const PCT = "cbot.exportInspections.pct"

/** Sütunlar; jargonlu olanlar ekranda `term` kimliğiyle (`cbot.term.<id>`) açıklanır. */
export function nationalColumns(t) {
  return [
    { key: "week", label: t("cbot.exportInspections.col.week") },
    { key: "date", label: t("cbot.exportInspections.col.weekEnding"), term: "inspWeekEnding" },
    { key: "volume", label: t("cbot.exportInspections.col.thisWeek") },
    { key: "lastWeek", label: t("cbot.exportInspections.col.lastWeek") },
    { key: "lastYear", label: t("cbot.exportInspections.col.lastYear") },
    { key: "vsYear", label: t("cbot.exportInspections.col.vsYear") },
    { key: "avg5", label: t("cbot.exportInspections.col.avg5"), term: "inspAvg" },
    { key: "mytd", label: t("cbot.exportInspections.col.mytd"), term: "inspMytd" },
    { key: "prevMytd", label: t("cbot.exportInspections.col.prevMytd"), term: "inspMytd" },
    { key: "vsMytd", label: t("cbot.exportInspections.col.vsMytd"), term: "inspMytdChange" },
  ]
}

/** Haftalık satırlar → hücre metinleri; ekran ve PNG aynı diziyi kullanır. */
export function nationalCells(weekly, t) {
  return weekly.map((w) => [
    String(w.week),
    w.date ? formatDate(w.date) : fmtVol(null),
    fmtVol(w.volume),
    fmtVol(w.lastWeek),
    fmtVol(w.lastYear),
    fmtPct(pctChange(w.volume, w.lastYear), t, PCT),
    fmtVol(w.avg5),
    fmtVol(w.mytd),
    fmtVol(w.prevMytd),
    fmtPct(pctChange(w.mytd, w.prevMytd), t, PCT),
  ])
}

export const pngTable = (columns, rows) => ({
  columns: columns.map((c, i) => ({ label: c.label, align: i > 1 ? "right" : undefined })),
  rows,
})
