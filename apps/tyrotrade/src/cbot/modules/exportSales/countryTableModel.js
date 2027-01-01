import { MISSING, fmtPct, fmtVol, toMmt } from "./format"
import { formatNumber } from "@/freight/lib/format"
import { isNum, myLabel } from "./numeric"

const K = "cbot.exportSales.countries"
const PCT = "cbot.exportSales.pct"
export const BAR_LIMIT = 20

export function countryColumns(t, my) {
  const right = { align: "right" }
  return [
    { key: "country", label: t(`${K}.col.country`) },
    { key: "lastYear", label: myLabel(my - 1), ...right },
    { key: "current", label: myLabel(my), ...right },
    { key: "diff", label: t(`${K}.col.diff`), delta: true, ...right },
    { key: "pct", label: t("cbot.exportSales.col.vsYear"), delta: true, ...right },
    { key: "avg5", label: t("cbot.exportSales.col.avg5"), term: "salesAvg", ...right },
    { key: "share", label: t(`${K}.col.share`), term: "salesCountryShare", ...right },
  ]
}

const signed = (v) => (isNum(v) ? `${v > 0 ? "+" : ""}${formatNumber(v)}` : MISSING)

const cells = (label, r, t) => [
  label,
  fmtVol(r.lastYear),
  fmtVol(r.current),
  signed(r.diff),
  fmtPct(r.pct, t, PCT),
  fmtVol(r.avg5),
  isNum(r.share) ? t(PCT, { v: formatNumber(r.share, 1) }) : MISSING,
]

export function countryTableRows(snapshot, layout, t) {
  const out = []
  for (const g of layout.regions) {
    out.push({ key: g.id, kind: "region", cells: cells(t(`${K}.region.${g.id}`), g.total, t) })
    for (const r of g.rows) out.push({ key: r.code, kind: "country", cells: cells(r.name, r, t) })
    if (g.other) out.push({ key: `${g.id}-other`, kind: "country", cells: cells(t(`${K}.other`, { n: g.other.count }), g.other, t) })
  }
  out.push({ key: "known", kind: "sum", cells: cells(t(`${K}.known`), snapshot.known, t) })
  out.push({ key: "unknown", kind: "sum", cells: cells(t(`${K}.unknown`), snapshot.unknown, t) })
  out.push({ key: "total", kind: "total", cells: cells(t(`${K}.total`), snapshot.total, t) })
  return out
}

export const countrySheet = (columns, rows) => ({
  columns,
  rows: rows.map((r) => r.cells),
  strong: rows.flatMap((r, i) => (r.kind === "region" || r.kind === "total" ? [i] : [])),
})

export function countryBars(snapshot, codes, unknownLabel) {
  const bar = (name, r) => ({ name, current: toMmt(r.current), lastYear: toMmt(r.lastYear), avg5: toMmt(r.avg5) })
  const shown = snapshot.rows.filter((r) => codes.has(r.code)).slice(0, BAR_LIMIT).map((r) => bar(r.name, r))
  return unknownLabel && (snapshot.unknown.current || snapshot.unknown.lastYear) ? [...shown, bar(unknownLabel, snapshot.unknown)] : shown
}
