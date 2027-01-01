import { expenseTotals } from "@/lib/requestForm"


export function categoryGroup(title) {
  const s = String(title ?? "").toLocaleLowerCase("tr")
  if (s.includes("(yurtiçi)")) return "domestic"
  if (s.includes("(yurtdışı)")) return "abroad"
  return "other"
}

const GROUP_ORDER = ["domestic", "abroad", "other"]

export function groupOptions(options, groupOf, order = GROUP_ORDER) {
  const by = new Map()
  for (const o of options) {
    const g = groupOf(o)
    if (!by.has(g)) by.set(g, [])
    by.get(g).push(o)
  }
  if (by.size < 2) return null
  const rank = (g) => (order.includes(g) ? order.indexOf(g) : order.length)
  return [...by.entries()]
    .sort(([a], [b]) => rank(a) - rank(b))
    .map(([key, list]) => ({ key, options: list }))
}

export function expenseSummary(rows, locale) {
  const totals = Object.entries(expenseTotals(rows, locale)).sort(([a, x], [b, y]) =>
    a === "TRY" ? -1 : b === "TRY" ? 1 : y - x || a.localeCompare(b),
  )
  return { count: rows.length, totals }
}

export function filledCount(values, names) {
  return names.filter((n) => values?.[n] !== undefined && String(values[n]).trim() !== "").length
}

export const insertAt = (list, at, item) => [...list.slice(0, at), item, ...list.slice(at)]

export const carryOver = (fresh, last) => ({
  ...fresh,
  date: last?.date ?? fresh.date,
  currency: last?.currency ?? fresh.currency,
})

export const detailError = (errors, names) => names.some((n) => errors?.[n])

export function withDefaults(fields, values) {
  const out = { ...values }
  for (const f of fields)
    if (out[f.name] === undefined && f.slot.addDefault) out[f.name] = f.slot.addDefault(values)
  return out
}
