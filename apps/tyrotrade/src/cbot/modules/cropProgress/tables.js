import { dirOf } from "@/cbot/lib/headline"
import { formatDate } from "@/freight/lib/format"
import { stateRow } from "./cropData"
import { categorySum } from "./season"


const text = (label, align, term) => (term ? { label, align, term } : { label, align })

export const CATEGORY_KEYS = ["vp", "p", "f", "g", "e"]

export function compareItems(snap, opts, fmt) {
  const { t, pct, pts } = fmt
  const { condition = false, cropYear = Number(snap.period.slice(0, 4)), avg5 = null } = opts ?? {}
  const average = condition ? avg5 : snap.average
  const vsAverage = condition ? (avg5 == null || snap.value == null ? null : snap.value - avg5) : snap.vsAverage
  const versus = (key, label, diff, ref, caption, term) => ({
    key,
    label,
    term,
    value: diff == null ? "—" : pts(diff),
    dir: dirOf(diff),
    caption: ref == null ? t(condition && key === "avg" ? "cbot.cropProgress.cmp.noAverage" : "cbot.cropProgress.cmp.missing") : caption,
  })
  const range = { from: cropYear - 5, to: cropYear - 1, v: pct(average == null ? null : Math.round(average)) }
  return [
    {
      key: "now",
      main: true,
      label: t("cbot.cropProgress.col.thisWeek"),
      value: pct(snap.value),
      caption: fmt.week(snap.period, snap.released),
    },
    versus("prev", t("cbot.cropProgress.cmp.vsLastWeek"), snap.vsPrevious, snap.previous, t("cbot.cropProgress.cmp.lastWeek", { v: pct(snap.previous) })),
    versus(
      "year",
      t("cbot.cropProgress.cmp.vsLastYear"),
      snap.vsLastYear,
      snap.lastYear,
      t("cbot.cropProgress.cmp.lastYear", { year: fmt.cropYear(cropYear - 1), v: pct(snap.lastYear) }),
    ),
    versus(
      "avg",
      t("cbot.cropProgress.cmp.vsAverage"),
      vsAverage == null ? null : Math.round(vsAverage),
      average,
      t(condition ? "cbot.cropProgress.cmp.averageCalc" : "cbot.cropProgress.cmp.average", range),
      "cropAverage",
    ),
  ]
}

export function historyItems(stats, value, fmt) {
  const { t, pct, pts } = fmt
  if (!stats?.n) return []
  const diff = value == null ? null : Math.round(value - stats.avg)
  return [
    {
      key: "avg",
      label: t("cbot.cropProgress.hist.vsAvg", { n: stats.n }),
      value: diff == null ? "—" : pts(diff),
      dir: dirOf(diff),
      caption: t("cbot.cropProgress.hist.avg", { v: pct(Math.round(stats.avg)) }),
    },
    { key: "min", main: true, label: t("cbot.cropProgress.hist.min"), value: pct(stats.min.value), caption: fmt.cropYear(stats.min.year) },
    { key: "max", main: true, label: t("cbot.cropProgress.hist.max"), value: pct(stats.max.value), caption: fmt.cropYear(stats.max.year) },
  ]
}

export function historyHead(stats, t) {
  if (!stats?.n) return t("cbot.cropProgress.hist.none")
  const vars = { n: stats.n, from: stats.from, to: stats.to, span: stats.span }
  return t(stats.n < stats.span ? "cbot.cropProgress.hist.headShort" : "cbot.cropProgress.hist.head", vars)
}

export function conditionTable(dist, snap, fmt) {
  const { t, pct } = fmt
  const cols = [dist.now, dist.previous, dist.lastYear]
  const rows = CATEGORY_KEYS.map((k, i) => ({ key: k, cells: [t(`cbot.cropProgress.cat.${k}`), ...cols.map((c) => pct(c?.[i]))] }))
  rows.push({ key: "total", cells: [t("cbot.cropProgress.condition.total"), ...cols.map((c) => pct(categorySum(c)))] })
  rows.push({
    key: "ge",
    bold: true,
    term: "cropGoodExcellent",
    cells: [t("cbot.cropProgress.row.goodExcellent"), pct(snap.value), pct(snap.previous), pct(snap.lastYear)],
  })
  return {
    columns: [
      text(t("cbot.cropProgress.condition.rating"), "left"),
      text(t("cbot.cropProgress.col.thisWeek"), "right"),
      text(t("cbot.cropProgress.col.lastWeek"), "right"),
      text(t("cbot.cropProgress.col.lastYear"), "right"),
    ],
    rows,
  }
}

export function seasonTable(rows, year, fmt) {
  const { t, pct } = fmt
  return {
    columns: [
      text(t("cbot.cropProgress.col.weekEnding"), "left", "cropWeekEnding"),
      text(fmt.cropYear(year), "right", "cropYear"),
      text(fmt.cropYear(year - 1), "right"),
      text(t("cbot.cropProgress.legend.average", { from: year - 5, to: year - 1 }), "right", "cropAverage"),
    ],
    rows: rows
      .filter((r) => r.thisYear != null || r.lastYear != null || r.average != null)
      .reverse()
      .map((r) => ({ key: r.period, cells: [formatDate(r.period), pct(r.thisYear), pct(r.lastYear), pct(r.average)] })),
  }
}


export function stateTable(table, fmt) {
  const { t, pct } = fmt
  const condition = table.stage === "condition"
  const nat = table.national
  const states = table.states.map(stateRow)
  const head = text(t("cbot.cropProgress.col.state"), "left")
  const cats = (r) => CATEGORY_KEYS.map((_, i) => pct(r.categories?.[i]))

  const columns = condition
    ? [
        head,
        text(t("cbot.cropProgress.row.goodExcellent"), "right", "cropGoodExcellent"),
        text(t("cbot.cropProgress.col.lastWeek"), "right"),
        ...CATEGORY_KEYS.map((k) => text(t(`cbot.cropProgress.cat.${k}`), "right")),
      ]
    : [
        head,
        text(t("cbot.cropProgress.col.thisWeek"), "right"),
        text(t("cbot.cropProgress.col.lastWeek"), "right"),
        text(t("cbot.cropProgress.col.lastYear"), "right"),
        text(t("cbot.cropProgress.col.average"), "right", "cropAverage"),
      ]

  const cells = (r) =>
    condition ? [pct(r.value), pct(r.previous), ...cats(r)] : [pct(r.value), pct(r.previous), pct(r.lastYear), pct(r.average)]

  const rows = states.map((r) => ({ key: r.name, cells: [r.name, ...cells(r)] }))
  if (nat) {
    const label = t("cbot.cropProgress.row.national", { n: table.coverage?.states ?? states.length })
    rows.unshift({ key: "__national", bold: true, term: "cropCoverage", cells: [label, ...cells({ ...nat, categories: nat.categories })] })
  }
  return { columns, rows }
}

export function pngTable(built) {
  return {
    columns: built.columns.map((c) => ({ label: c.sub ? `${c.label} ${c.sub}` : c.label, align: c.align })),
    rows: built.rows.map((r) => r.cells),
  }
}

export function pngSource(built, source, t) {
  const dash = built.rows.some((r) => r.cells.includes("—"))
  return dash ? `${source} · ${t("cbot.cropProgress.png.missing")}` : source
}
