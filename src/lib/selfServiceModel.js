import {
  ADVANCE_EXTRAS,
  dateOnly,
  extrasOf,
  HEADER_EXTRAS,
  label,
  LEAVE_EXTRAS,
  LINE_EXTRAS,
  toNumber,
} from "@/lib/selfServiceFields"
import { expenseCategoryName, leaveTypeCode, purposeKeyOf } from "@/lib/selfServiceNames"
import { foldText, statusKind } from "@/lib/selfServiceStatus"
import { halfDayFix } from "@/lib/leaveHalfDay"


export { dateOnly, label, toNumber } from "@/lib/selfServiceFields"
export { statusTone } from "@/lib/selfServiceStatus"

const LEAVE_STATUS_FIELD = "status"

export function leaveStatusLabel(raw, flow = null) {
  const s = String(raw ?? "")
    .trim()
    .toLowerCase()
  if (/cancel/.test(s)) return "Cancelled"
  if (/completed|permission paper/.test(s)) return "Completed"
  if (flow === "completed") return "Completed"
  if (flow === "canceled") return "Cancelled"
  if (!s) return flow ? "Pending approval" : ""
  return "Pending approval"
}

export function toBalance(row) {
  if (!row) return null
  return {
    claim: toNumber(row.claim),
    used: toNumber(row.used),
    remain: toNumber(row.remain),
  }
}

function titleCase(raw) {
  return String(raw ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toLocaleUpperCase("tr") + w.slice(1).toLocaleLowerCase("tr"))
    .join(" ")
}

export function toWorker(row, alias) {
  const personnel = String(row?.personnel ?? "").trim()
  if (!personnel) return null
  const worker = { alias, personnel }
  const name = titleCase(row.name)
  if (name) worker.name = name
  const title = String(row.title ?? "").trim()
  if (title) worker.title = title
  const position = String(row.position ?? "").trim()
  if (position) worker.position = position
  const number = String(row.workerNumber ?? "").trim()
  if (number) worker.workerNumber = number
  return worker
}

const rowId = (row) => row?.id ?? null

export function toLeave(row, flow = null) {
  const start = dateOnly(row.start)
  const end = dateOnly(row.end) ?? start
  const type = label(row, "type")
  const span = halfDayFix({
    start,
    end,
    days: toNumber(row.days),
    hours: toNumber(row.hours),
  })
  const { days } = span
  const status =
    LEAVE_STATUS_FIELD in row ? leaveStatusLabel(label(row, LEAVE_STATUS_FIELD), flow) : ""
  const extra = extrasOf(row, LEAVE_EXTRAS).filter(
    (x) => x.kind !== "time" || days == null || days < 1,
  )
  return {
    kind: "leave",
    id: rowId(row) ?? `${row.start}-${row.type}`,
    type,
    typeCode: leaveTypeCode(type),
    start,
    end,
    days,
    hours: span.hours,
    half: span.half === true,
    description: label(row, "description"),
    status,
    statusKind: statusKind(status),
    extra,
    date: start,
  }
}

export function toAdvance(row) {
  const currency = label(row, "currency") || "TRY"
  const status = label(row, "status")
  const purpose = label(row, "purpose")
  return {
    kind: "advance",
    id: String(row.number ?? ""),
    number: String(row.number ?? ""),
    date: dateOnly(row.date),
    purpose,
    purposeKey: purposeKeyOf(purpose),
    location: label(row, "location"),
    amount: toNumber(row.amount),
    currency,
    note: label(row, "note"),
    status,
    statusKind: statusKind(status),
    extra: extrasOf(row, ADVANCE_EXTRAS, { currency }),
  }
}

const same = (a, b) => a != null && b != null && Math.abs(a - b) < 0.005

function lineExtras(row, amount) {
  const extra = extrasOf(row, LINE_EXTRAS)
  const mst = extra.find((x) => x.key === "amountMst")?.value
  const domestic = mst == null ? false : same(mst, amount)
  return extra.filter((x) => {
    if (x.key === "amountMst") return !domestic
    if (x.key === "exchangeRate") return !domestic && x.value !== 1
    if (x.key === "amountReporting") return !same(x.value, amount) && !same(x.value, mst)
    return true
  })
}

function toLine(row, number, index) {
  const amount = toNumber(row.amount)
  const category = label(row, "category")
  const order = toNumber(row.order)
  return {
    id: order != null ? String(order) : `${number}#${index}`,
    order,
    date: dateOnly(row.date),
    category,
    categoryName: expenseCategoryName(category),
    amount,
    currency: label(row, "currency") || "TRY",
    explanation: label(row, "explanation"),
    company: label(row, "company"),
    extra: lineExtras(row, amount),
  }
}

const byDate = (a, b) =>
  (a.date?.getTime() ?? Infinity) - (b.date?.getTime() ?? Infinity) ||
  (a.order ?? Infinity) - (b.order ?? Infinity)

const unique = (list) => [...new Set(list.filter(Boolean))]

export function toExpenses(rows, headers = {}) {
  const reports = new Map()
  for (const row of rows ?? []) {
    const number = String(row.number ?? "")
    if (!number) continue
    const report = reports.get(number) ?? { kind: "expense", id: number, number, lines: [] }
    report.lines.push(toLine(row, number, report.lines.length))
    reports.set(number, report)
  }
  return [...reports.values()].map((r) => {
    const lines = r.lines.sort(byDate)
    const dates = lines.map((l) => l.date).filter(Boolean)
    const head = headers[r.number]
    const status = typeof head === "string" ? head : head ? label(head, "status") : ""
    return {
      ...r,
      lines,
      date: dates.length ? new Date(Math.max(...dates.map((d) => d.getTime()))) : null,
      categories: unique(lines.map((l) => l.category)),
      categoryNames: unique(lines.map((l) => l.categoryName)),
      company: lines.find((l) => l.company)?.company ?? "",
      totals: sumByCurrency(lines),
      status,
      statusKind: statusKind(status),
      extra: head && typeof head === "object" ? extrasOf(head, HEADER_EXTRAS) : [],
    }
  })
}

export function sumByCurrency(items) {
  const out = {}
  for (const it of items ?? []) {
    if (it.amount == null) continue
    out[it.currency] = (out[it.currency] ?? 0) + it.amount
  }
  return out
}

export function inYear(records, year) {
  return year == null ? records : records.filter((r) => r.date?.getFullYear() === year)
}

export function yearsOf(...lists) {
  const set = new Set()
  for (const list of lists) for (const r of list ?? []) if (r.date) set.add(r.date.getFullYear())
  return [...set].sort((a, b) => b - a)
}

export function monthKey(date) {
  return date ? `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}` : ""
}

export function groupByMonth(records) {
  const groups = new Map()
  for (const r of records) {
    const key = monthKey(r.date) || "none"
    if (!groups.has(key)) groups.set(key, { key, date: r.date, items: [] })
    groups.get(key).items.push(r)
  }
  return [...groups.values()].sort((a, b) =>
    a.key === "none" ? 1 : b.key === "none" ? -1 : b.key.localeCompare(a.key),
  )
}

function haystack(r) {
  const extras = (list) =>
    (list ?? []).filter((x) => typeof x.value === "string" && !x.i18n).map((x) => x.value)
  return [
    r.number,
    r.type,
    r.typeCode,
    r.typeName,
    r.description,
    r.purpose,
    r.purposeName,
    r.location,
    r.note,
    r.status,
    r.statusName,
    ...(r.categories ?? []),
    ...(r.categoryNames ?? []),
    ...extras(r.extra),
    ...(r.lines ?? []).flatMap((l) => [l.explanation, l.company, ...extras(l.extra)]),
  ]
}

export function matches(record, query) {
  const q = foldText(query)
  if (!q) return true
  return foldText(haystack(record).filter(Boolean).join(" \u0001 ")).includes(q)
}

export const recordKey = (r) => `${r.kind}:${r.id}`

export function newRecordKeys(prev, next) {
  const out = new Set()
  for (const part of ["leaves", "expenses", "advances"]) {
    if (!prev?.[part] || !next?.[part]) continue
    const seen = new Set(prev[part].map(recordKey))
    for (const r of next[part]) if (!seen.has(recordKey(r))) out.add(recordKey(r))
  }
  return out
}
