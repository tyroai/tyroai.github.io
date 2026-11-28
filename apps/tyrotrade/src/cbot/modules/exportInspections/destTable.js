import { formatNumber } from "@/freight/lib/format"
import { MISSING, fmtPct, fmtVol } from "../exportSales/format"
import { isNum, pctChange } from "../exportSales/numeric"
import { destinationLabel } from "./names"

const PCT = "cbot.exportInspections.pct"

/** Sütunlar; jargonlu olanlar ekranda `term` kimliğiyle (`cbot.term.<id>`) açıklanır. */
export function destColumns(t) {
  return [
    { key: "rank", label: t("cbot.exportInspections.col.rank") },
    { key: "dest", label: t("cbot.exportInspections.col.destination"), term: "inspDestination" },
    { key: "thisWeek", label: t("cbot.exportInspections.col.thisWeek") },
    { key: "lastWeek", label: t("cbot.exportInspections.col.lastWeek") },
    { key: "lastYear", label: t("cbot.exportInspections.col.lastYear") },
    { key: "mytd", label: t("cbot.exportInspections.col.mytd"), term: "inspMytd" },
    { key: "prevMytd", label: t("cbot.exportInspections.col.prevMytd"), term: "inspMytd" },
    { key: "vsMytd", label: t("cbot.exportInspections.col.vsMytd"), term: "inspMytdChange" },
    { key: "share", label: t("cbot.exportInspections.col.share"), term: "inspShare" },
  ]
}

const share = (v, t) => (isNum(v) ? t(PCT, { v: formatNumber(v, 1) }) : MISSING)

function cells(label, r, t, rank) {
  return [
    rank,
    label,
    fmtVol(r.thisWeek),
    fmtVol(r.lastWeek),
    fmtVol(r.lastYear),
    fmtVol(r.mytd),
    fmtVol(r.prevMytd),
    fmtPct(pctChange(r.mytd, r.prevMytd), t, PCT),
    share(r.share, t),
  ]
}

/** Sıralama → hücre metinleri; "diğer" satırı en sonda, sırası boş. */
export function destCells(ranking, t) {
  const rows = ranking.rows.map((r, i) => cells(destinationLabel(r.name), r, t, String(i + 1)))
  if (ranking.other) rows.push(cells(t("cbot.exportInspections.dest.other", { n: ranking.other.count }), ranking.other, t, ""))
  return rows
}

/** Çubuk grafik verisi: ilk `limit` hedef; bir yanda güncel, bir yanda karşılaştırma. */
export function destBars(ranking, basis, limit = 10) {
  const cur = basis === "week" ? "thisWeek" : "mytd"
  const cmp = basis === "week" ? "lastYear" : "prevMytd"
  return ranking.rows.slice(0, limit).map((r) => ({ name: destinationLabel(r.name), current: r[cur], compare: r[cmp] }))
}

/** Ekran okuyucu özeti (grafiğin adı `aria-label`da): ölçütte ilk hedefler, görünen çubuk verisiyle aynı diziden. */
export function destSummary({ data, label, format, limit = 3 }) {
  const top = data
    .filter((d) => isNum(d.current))
    .slice(0, limit)
    .map((d) => `${d.name} ${format(d.current)}`)
  return top.length ? `${label}: ${top.join("; ")}` : ""
}
