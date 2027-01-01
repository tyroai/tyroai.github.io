import "@/lib/i18n/selfService"
import { fold } from "@/lib/fold"
import { STATUS_RULES } from "@/lib/selfServiceStatusRules"


export const STATUS_KINDS = [
  "pending",
  "returned",
  "draft",
  "approved",
  "completed",
  "rejected",
  "cancelled",
  "other",
  "none",
]

export const STATUS_ORDER = STATUS_KINDS.filter((k) => k !== "none")

export const COUNTED_IN_TOTALS = Object.freeze(["approved", "completed", "none"])

export const VOID_STATUSES = Object.freeze(["draft", "rejected", "cancelled"])

export const EXCLUDED_FROM_TOTALS = Object.freeze(
  STATUS_KINDS.filter((k) => !COUNTED_IN_TOTALS.includes(k)),
)

export const STATUS_TONE = Object.freeze({
  pending: "warning",
  returned: "warning",
  draft: "neutral",
  approved: "success",
  completed: "success",
  rejected: "danger",
  cancelled: "neutral",
  other: "neutral",
  none: "neutral",
})

const KIND_SET = new Set(STATUS_KINDS)

const MARKS = /[\u0300-\u036f\u064b-\u065f\u0670\u0640\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g

export function foldText(value) {
  return fold(
    String(value ?? "")
      .normalize("NFD")
      .replace(MARKS, ""),
  )
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/\s+/g, " ")
}

function foldStatus(value) {
  return foldText(
    String(value ?? "")
      .replace(/([a-z])([A-Z])/g, "$1 $2")
      .replace(/_+/g, " "),
  )
}

const RULES = STATUS_RULES.map(([kind, test]) => [
  kind,
  Array.isArray(test) ? test.map((w) => (w instanceof RegExp ? w : foldStatus(w))) : test,
])

const has = (s, w) => (w instanceof RegExp ? w.test(s) : s.includes(w))
const hit = (test, s) => (Array.isArray(test) ? test.some((w) => has(s, w)) : has(s, test))

const memo = new Map()

const opaque = (raw) => /^@/.test(raw) || /^[-+]?\d+(?:[.,]\d+)?$/.test(raw)

export function statusKind(label) {
  const raw = String(label ?? "").trim()
  if (!raw) return "none"
  if (memo.has(raw)) return memo.get(raw)
  let kind = "other"
  if (!opaque(raw)) {
    const s = foldStatus(raw)
    kind = RULES.find(([, test]) => hit(test, s))?.[0] ?? "other"
  }
  if (memo.size > 500) memo.clear()
  memo.set(raw, kind)
  return kind
}

function kindOf(value) {
  if (value && typeof value === "object") return value.statusKind ?? statusKind(value.status)
  return KIND_SET.has(value) ? value : statusKind(value)
}

export function statusTone(label) {
  return STATUS_TONE[statusKind(label)]
}

export function formAllowed(value) {
  const kind = kindOf(value)
  return kind !== "draft" && kind !== "returned" && kind !== "rejected" && kind !== "cancelled"
}

export function countsInTotals(value) {
  return COUNTED_IN_TOTALS.includes(kindOf(value))
}

export function isLive(value) {
  return !VOID_STATUSES.includes(kindOf(value))
}

export function statusText(label, t) {
  const kind = statusKind(label)
  if (kind === "none") return ""
  const raw = String(label).trim()
  if (kind === "other" && !opaque(raw)) return raw
  return t(`selfService.status.${kind}`)
}
