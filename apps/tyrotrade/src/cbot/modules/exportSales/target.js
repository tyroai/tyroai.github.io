import { formatDate, formatNumber } from "@/freight/lib/format"
import { indexFile } from "../wasde/model"
import { fmtVol, MISSING } from "./format"
import { isNum, mean, myLabel } from "./numeric"
import { metricValue } from "./salesLogic"

const LB_KG = 0.45359237
const BUSHEL_56 = (1e6 * 56 * LB_KG) / 1000
const BUSHEL_60 = (1e6 * 60 * LB_KG) / 1000

export const MT_PER_UNIT = {
  corn: { "Million Bushels": BUSHEL_56 },
  wheat: { "Million Bushels": BUSHEL_60 },
  soybean: { "Million Bushels": BUSHEL_60 },
  soymeal: { "Thousand Short Tons": (1000 * 2000 * LB_KG) / 1000 },
  soyoil: { "Million Pounds": (1e6 * LB_KG) / 1000 },
}

export function toMetricTons(product, unit, value) {
  const factor = MT_PER_UNIT[product]?.[unit]
  return isNum(value) && factor ? value * factor : null
}

export function usExportTarget(wasdeFile, product, my) {
  if (!wasdeFile?.series) return null
  const index = indexFile(wasdeFile)
  const metric = index.byProduct.get(product)?.get("United States|domestic")?.metrics.get("exports")
  const item = metric?.items.get(myLabel(my))
  if (!item) return null
  for (let i = item.values.length - 1; i >= 0; i--) {
    if (!isNum(item.values[i])) continue
    const release = index.releases[item.start + i]
    return { value: item.values[i], unit: metric.unit, mt: toMetricTons(product, metric.unit, item.values[i]), date: release?.date ?? null }
  }
  return null
}

export const shareOf = (value, target) => (isNum(value) && isNum(target) && target > 0 ? (value / target) * 100 : null)

function line(id, my, date, target, commitments, accumulated) {
  return { id, my, date, target, commitments, accumulated, commitShare: shareOf(commitments, target?.mt), shipShare: shareOf(accumulated, target?.mt) }
}

export function targetModel(snapshot, rows, wasdeFile, product) {
  const { my, week } = snapshot
  const byKey = new Map(rows.map((r) => [`${r[1]}|${r[2]}`, r]))
  const at = (y, id) => metricValue(byKey.get(`${y}|${week}`), id)
  const now = (id) => snapshot.metrics.find((m) => m.id === id)
  const target = usExportTarget(wasdeFile, product, my)
  const prior = [1, 2, 3, 4, 5].map((k) => line("prior", my - k, null, usExportTarget(wasdeFile, product, my - k), at(my - k, "commitments"), at(my - k, "accumulated")))
  const avgOf = (key) => (prior.every((p) => isNum(p[key])) ? mean(prior.map((p) => p[key])) : null)
  const avg = { id: "avg5", my: null, date: null, target: null, commitments: avgOf("commitments"), accumulated: avgOf("accumulated"), commitShare: avgOf("commitShare"), shipShare: avgOf("shipShare") }
  return {
    my,
    week,
    rows: [
      line("now", my, snapshot.date, target, now("commitments").now, now("accumulated").now),
      line("previous", my, snapshot.previousDate, target, now("commitments").previous, now("accumulated").previous),
      { ...prior[0], id: "lastYear", date: snapshot.lastYearDate },
      avg,
      line("next", my + 1, snapshot.date, usExportTarget(wasdeFile, product, my + 1), now("nextOutstanding").now, null),
    ],
  }
}

const UNIT_KEY = {
  "Million Bushels": "cbot.exportSales.target.unit.mbu",
  "Thousand Short Tons": "cbot.exportSales.target.unit.kst",
  "Million Pounds": "cbot.exportSales.target.unit.mlb",
}
const ROW_KEY = {
  now: "cbot.exportSales.col.thisWeek",
  previous: "cbot.exportSales.col.lastWeek",
  lastYear: "cbot.exportSales.col.lastYear",
  avg5: "cbot.exportSales.col.avg5",
  next: "cbot.exportSales.target.next",
}

export function targetTable(model, t) {
  const pct = (v) => (isNum(v) ? t("cbot.exportSales.pct", { v: formatNumber(v, 1) }) : MISSING)
  const original = (target) =>
    target && UNIT_KEY[target.unit] ? t(UNIT_KEY[target.unit], { v: formatNumber(target.value, Number.isInteger(target.value) ? 0 : 2) }) : MISSING
  return {
    columns: [
      { key: "period", label: t("cbot.exportSales.target.col.period") },
      { key: "usda", label: t("cbot.exportSales.target.col.usda"), term: "salesTarget", align: "right" },
      { key: "usdaMt", label: t("cbot.exportSales.target.col.usdaMt"), align: "right" },
      { key: "release", label: t("cbot.exportSales.target.col.release"), align: "right" },
      { key: "commit", label: t("cbot.exportSales.target.col.commit"), align: "right" },
      { key: "commitShare", label: t("cbot.exportSales.target.col.commitShare"), term: "salesTargetShare", align: "right" },
      { key: "shipped", label: t("cbot.exportSales.target.col.shipped"), align: "right" },
      { key: "shipShare", label: t("cbot.exportSales.target.col.shipShare"), term: "salesTargetShare", align: "right" },
    ],
    rows: model.rows.map((r) => [
      [t(ROW_KEY[r.id]), r.my === null ? null : myLabel(r.my), r.date ? formatDate(r.date) : null].filter(Boolean).join(" · "),
      original(r.target),
      fmtVol(r.target?.mt),
      r.target?.date ? formatDate(r.target.date) : MISSING,
      fmtVol(r.commitments),
      pct(r.commitShare),
      fmtVol(r.accumulated),
      pct(r.shipShare),
    ]),
  }
}
