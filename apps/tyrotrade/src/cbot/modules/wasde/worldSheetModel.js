import { diff } from "./compare"
import { entriesOf, groupsFor } from "./model"

export const SHEET_METRICS = ["beginning", "production", "imports", "domestic", "exports", "ending", "stu"]

const AGGREGATES = ["World", "Total Foreign", "World Less China", "Major Exporters", "Major Importers"]
const LEAD = [...AGGREGATES, "United States"]

export function sheetGroups(index, product) {
  const groups = groupsFor(index, product).filter((g) => g.basis === "metric")
  return groups.some((g) => g.region === "World") ? groups : []
}

export function sheetPeriods(groups, product, i) {
  const world = groups.find((g) => g.region === "World")
  if (!world) return []
  const entries = entriesOf(world, product)
  const all = new Set(entries.flatMap((e) => e.periods))
  return [...all].filter((p) => entries.some((e) => e.get(p, i) !== null)).sort()
}

export function sheetRows(groups, product, { period, i, name = (r) => r }) {
  let unit = null
  const rows = []
  for (const group of groups) {
    const entries = entriesOf(group, product)
    const cells = {}
    let any = false
    for (const id of SHEET_METRICS) {
      const e = entries.find((x) => x.id === id)
      if (!e) continue
      if (id !== "stu") unit ??= e.unit
      const value = e.get(period, i)
      const previous = i > 0 ? e.get(period, i - 1) : null
      if (value !== null || previous !== null) any = true
      cells[id] = { value, previous, change: diff(value, previous, e.decimals), decimals: e.decimals }
    }
    if (any) rows.push({ region: group.region, aggregate: AGGREGATES.includes(group.region), cells })
  }
  const rank = (r) => (LEAD.includes(r.region) ? LEAD.indexOf(r.region) : LEAD.length)
  rows.sort((a, b) => rank(a) - rank(b) || name(a.region).localeCompare(name(b.region)))
  return { unit, rows }
}

export function sheetTable({ rows, metrics, labels, fmt }) {
  const groups = metrics.map((id) => ({ id, label: labels.metric(id) }))
  const columns = [{ label: labels.region }]
  for (const g of groups) {
    columns.push(
      { label: `${g.label} · ${labels.previous}`, head: [g.label, labels.previous], align: "right", metric: g.id, part: "previous" },
      { label: `${g.label} · ${labels.current}`, head: [g.label, labels.current], align: "right", metric: g.id, part: "current" },
      { label: `${g.label} · ${labels.change}`, head: [g.label, labels.change], align: "right", metric: g.id, part: "change", delta: true },
    )
  }
  const body = rows.map((r) => ({
    key: r.region,
    aggregate: r.aggregate,
    world: r.region === "World",
    cells: [
      labels.name(r.region),
      ...metrics.flatMap((id) => {
        const c = r.cells[id]
        if (!c) return [fmt.num(null), fmt.num(null), fmt.signed(null)]
        return [fmt.num(c.previous, c.decimals), fmt.num(c.value, c.decimals), fmt.signed(c.change, c.decimals)]
      }),
    ],
  }))
  return { groups, columns, rows: body }
}

export function downloadTable(model) {
  return {
    columns: model.columns.map((c) => ({ label: (c.head ?? [c.label]).join("\n"), align: c.align, delta: c.delta })),
    rows: model.rows.map((r) => r.cells),
  }
}
