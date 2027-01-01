import { formatDate } from "@/freight/lib/format"
import { fmtMmt, fmtPct, MISSING } from "../exportSales/format"
import { pctChange } from "../exportSales/numeric"

const PCT = "cbot.exportInspections.pct"

export const histYearsOf = (weekly) => Math.max(0, ...weekly.map((w) => w.hist?.n ?? 0))

export function nationalColumns(t, mode = "weekly", n = 10) {
  const weekly = mode === "weekly"
  return [
    { key: "week", label: t("cbot.exportInspections.col.week") },
    { key: "date", label: t("cbot.exportInspections.col.weekEnding"), term: "inspWeekEnding" },
    weekly
      ? { key: "value", label: t("cbot.exportInspections.col.thisWeek"), term: "inspInspections" }
      : { key: "value", label: t("cbot.exportInspections.col.mytd"), term: "inspMytd" },
    weekly ? { key: "lastWeek", label: t("cbot.exportInspections.col.lastWeek") } : null,
    { key: "lastYear", label: t(weekly ? "cbot.exportInspections.col.lastYear" : "cbot.exportInspections.col.prevMytd") },
    { key: "vsYear", label: t(weekly ? "cbot.exportInspections.col.vsYear" : "cbot.exportInspections.col.vsMytd"), term: weekly ? undefined : "inspMytdChange" },
    { key: "avg3", label: t("cbot.exportInspections.col.avg3"), term: "inspAvg" },
    { key: "avg5", label: t("cbot.exportInspections.col.avg5"), term: "inspAvg" },
    { key: "avg10", label: t("cbot.exportInspections.col.avg10", { n }), term: "inspRange" },
    { key: "min10", label: t("cbot.exportInspections.col.min10", { n }), term: "inspRange" },
    { key: "max10", label: t("cbot.exportInspections.col.max10", { n }), term: "inspRange" },
  ].filter(Boolean)
}

export function nationalCells(weekly, t, mode = "weekly") {
  return weekly.map((w) =>
    [
      String(w.week),
      w.date ? formatDate(w.date) : MISSING,
      fmtMmt(w.value),
      mode === "weekly" ? fmtMmt(w.lastWeek) : null,
      fmtMmt(w.lastYear),
      fmtPct(pctChange(w.value, w.lastYear), t, PCT),
      fmtMmt(w.avg3),
      fmtMmt(w.avg5),
      fmtMmt(w.hist.avg),
      fmtMmt(w.hist.min),
      fmtMmt(w.hist.max),
    ].filter((cell) => cell !== null),
  )
}

export const pngTable = (columns, rows) => ({
  columns: columns.map((c, i) => ({ label: c.label, align: i > 1 ? "right" : undefined })),
  rows,
})
