import { isValidAmount } from "@/lib/promptTemplates"
import { formErrors } from "@/lib/requestForm"

export const EXPENSE_COLUMNS = [
  { id: "date", track: "minmax(8.5rem,9.5rem)", min: 8.5, locked: true },
  { id: "category", track: "minmax(11rem,1.15fr)", min: 11, locked: true },
  { id: "note", track: "minmax(6.5rem,1fr)", min: 6.5, locked: true },
  { id: "receipt", track: "minmax(5.5rem,0.55fr)", min: 5.5, locked: true },
  { id: "firm", track: "minmax(7rem,0.8fr)", min: 7, locked: true },
  { id: "location", track: "7.5rem", min: 7.5, hidden: true },
  { id: "people", track: "5.5rem", min: 5.5, hidden: true },
  { id: "amount", track: "12.5rem", min: 12.5, locked: true },
]

const BY_ID = new Map(EXPENSE_COLUMNS.map((c) => [c.id, c]))
const NUMBER_TRACK = 2.5
const ACTIONS_TRACK = 10
const ACTIONS_MIN = 10
const ACTIONS_COARSE = 12
const GAP = 0.5
const PAD = 1

export const columnOf = (id) => BY_ID.get(id) ?? null
export const isLocked = (id) => Boolean(BY_ID.get(id)?.locked)

export function defaultLayout() {
  return {
    order: EXPENSE_COLUMNS.map((c) => c.id),
    shown: EXPENSE_COLUMNS.filter((c) => !c.hidden).map((c) => c.id),
  }
}

export function normalizeLayout(raw) {
  const base = defaultLayout()
  if (!raw || !Array.isArray(raw.order) || !Array.isArray(raw.shown)) return base
  const known = raw.order.filter((id, i) => BY_ID.has(id) && raw.order.indexOf(id) === i)
  const added = base.order.filter((id) => !known.includes(id))
  const order = [...known, ...added]
  const shown = new Set(raw.shown.filter((id) => BY_ID.has(id)))
  for (const id of added) if (!BY_ID.get(id).hidden) shown.add(id)
  for (const c of EXPENSE_COLUMNS) if (c.locked) shown.add(c.id)
  return { order, shown: order.filter((id) => shown.has(id)) }
}

export const visibleColumns = (layout) => layout.order.filter((id) => layout.shown.includes(id))

export function setShown(layout, id, on) {
  if (!BY_ID.has(id) || (isLocked(id) && !on)) return layout
  const set = new Set(layout.shown)
  if (on) set.add(id)
  else set.delete(id)
  return { ...layout, shown: layout.order.filter((x) => set.has(x)) }
}

export function moveColumn(layout, id, delta) {
  const at = layout.order.indexOf(id)
  const to = at + delta
  if (at < 0 || to < 0 || to >= layout.order.length) return layout
  const order = [...layout.order]
  order.splice(at, 1)
  order.splice(to, 0, id)
  return { order, shown: order.filter((x) => layout.shown.includes(x)) }
}

export function reorderColumns(layout, order) {
  const same = order.length === layout.order.length && order.every((id) => BY_ID.has(id))
  if (!same || new Set(order).size !== order.length) return layout
  return { order: [...order], shown: order.filter((x) => layout.shown.includes(x)) }
}

export function gridTemplate(ids) {
  const tracks = ids.map((id) => BY_ID.get(id)?.track).filter(Boolean)
  return [`${NUMBER_TRACK}rem`, ...tracks, `var(--xg-actions,${ACTIONS_TRACK}rem)`].join(" ")
}

export function tableMinRem(ids, coarse = false) {
  const cols = ids.map((id) => BY_ID.get(id)?.min ?? 0)
  const actions = coarse ? ACTIONS_COARSE : ACTIONS_MIN
  const sum = cols.reduce((a, b) => a + b, NUMBER_TRACK + actions)
  return sum + (cols.length + 1) * GAP + PAD
}

export function isColumnEmpty(id, values) {
  const v = values?.[id]
  if (id === "amount" || id === "people") return !isValidAmount(v)
  if (v instanceof Date) return false
  return v == null || String(v).trim() === ""
}

export function firstEmptyColumn(ids, values) {
  const empty = ids.filter((id) => isColumnEmpty(id, values))
  return empty.find(isLocked) ?? empty[0] ?? ids[0] ?? null
}

export function missingFields(ids, values) {
  const names = Object.keys(formErrors("expense", values))
  const rank = (n) => (ids.includes(n) ? ids.indexOf(n) : ids.length)
  return names.sort((a, b) => rank(a) - rank(b))
}

export function expenseProgress(rows, ids = []) {
  let left = 0
  let first = null
  for (const r of rows) {
    const names = missingFields(ids, r.values)
    left += names.length
    if (!first && names.length) first = { id: r.id, name: names[0] }
  }
  return { left, first }
}

export function neighbourOf(ids, id) {
  const at = ids.indexOf(id)
  if (at < 0) return null
  return ids[at + 1] ?? ids[at - 1] ?? null
}
