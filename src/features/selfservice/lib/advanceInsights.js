import { COMPANIES } from "@/data/hrValues"
import { parseAmount } from "@/lib/amountParse"
import { formErrors } from "@/lib/requestForm"


const ORDER = ["amount", "date", "purpose", "destination", "company", "payment", "document"]

export function readAdvanceAmount(values, locale = "tr") {
  const currency = values?.currency || "TRY"
  const raw = String(values?.amount ?? "").trim()
  if (!raw) return { state: "empty", currency }
  const got = parseAmount(raw, locale)
  if (!got) return { state: "unread", currency }
  const cur = got.currency ?? currency
  if (got.ambiguous) return { state: "ambiguous", options: got.ambiguous, currency: cur }
  return { state: "ok", value: got.value, currency: cur }
}

export function advanceInsights(values, { locale = "tr" } = {}) {
  const amount = readAdvanceAmount(values, locale)
  const errors = formErrors("advance", values)
  if (amount.state === "ok") delete errors.amount
  const rank = (k) => (ORDER.includes(k) ? ORDER.indexOf(k) : ORDER.length)
  const missing = Object.keys(errors)
    .sort((a, b) => rank(a) - rank(b))
    .map((field) => ({ field, error: errors[field] }))
  const code = values?.company || null
  return { amount, missing, company: code ? { code, title: COMPANIES[code] ?? null } : null }
}

export function openTotals(list) {
  const by = new Map()
  for (const a of list ?? []) by.set(a.currency, (by.get(a.currency) ?? 0) + (a.balance ?? 0))
  return [...by]
}
