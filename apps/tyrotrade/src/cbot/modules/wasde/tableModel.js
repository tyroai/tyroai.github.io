import { flagAt } from "./compare"
import { priorPeriod } from "./model"
import { COLUMN_TERM } from "./terms"
import { formatDate } from "@/freight/lib/format"

function stamp(parts) {
  return parts.filter(Boolean).join(" · ")
}

export function buildTable({ rows, releases, i, period, t, fmt }) {
  const last = priorPeriod(period)
  const hasPrevious = rows.some((r) => r.previous !== null)
  const hasLast = rows.some((r) => r.lastYear !== null)
  const flagText = (idx, p, has) => (has ? fmt.flag(flagAt(releases, idx, p)) : null)
  const prev = i > 0 ? releases[i - 1] : null
  const cur = releases[i]
  const columns = [
    { label: t("cbot.wasde.col.item") },
    {
      label: t("cbot.wasde.col.previous", { month: prev ? fmt.monthLong(prev.date) : "—" }),
      sub: spaced([period, flagText(i - 1, period, hasPrevious)]),
      title: prev ? stamp([`#${prev.number}`, period, flagText(i - 1, period, hasPrevious), formatDate(prev.date)]) : null,
      head: [spaced([period, flagText(i - 1, period, hasPrevious)]), prev ? fmt.monthYear(prev.date) : "—"],
      align: "right",
    },
    {
      label: t("cbot.wasde.col.current", { month: fmt.monthLong(cur.date) }),
      sub: spaced([period, flagText(i, period, true)]),
      title: stamp([`#${cur.number}`, period, flagText(i, period, true), formatDate(cur.date)]),
      head: [spaced([period, flagText(i, period, true)]), fmt.monthYear(cur.date)],
      align: "right",
    },
    {
      label: t("cbot.wasde.col.change"),
      sub: prev ? `${fmt.monthYear(cur.date)} − ${fmt.monthYear(prev.date)}` : null,
      head: [t("cbot.wasde.col.change"), prev ? `${fmt.monthYear(cur.date)} − ${fmt.monthYear(prev.date)}` : null],
      align: "right",
      delta: true,
    },
    {
      label: t("cbot.wasde.col.lastYear"),
      term: COLUMN_TERM.lastYear,
      sub: spaced([last, flagText(i, last, hasLast)]),
      head: [spaced([last, flagText(i, last, hasLast)]), fmt.monthYear(cur.date)],
      align: "right",
    },
  ]
  const body = rows.map((r) => ({
    key: r.key,
    id: r.id,
    sub: r.sub,
    unit: fmt.unit(r.unit),
    cells: [
      fmt.metric(r.label, r.name),
      fmt.num(r.previous, r.decimals),
      fmt.num(r.value, r.decimals),
      fmt.signed(r.change, r.decimals),
      fmt.num(r.lastYear, r.decimals),
    ],
  }))
  return { columns, rows: body }
}

const spaced = (parts) => parts.filter(Boolean).join(" ")

export function pngTable(model) {
  return {
    columns: model.columns.map((c) => ({ label: (c.head ?? [c.label]).filter(Boolean).join("\n"), align: c.align, delta: c.delta })),
    rows: model.rows.map((r) => [r.unit ? `${r.cells[0]}\n${r.unit}` : r.cells[0], ...r.cells.slice(1)]),
  }
}
