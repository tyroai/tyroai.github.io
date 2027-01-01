import { bcp47, getNumberFormat } from "@/lib/intl-cache"
import { PROMPT_TEMPLATES } from "@/lib/promptTemplates"
import { parseAmount } from "@/lib/requestForm"


const ORDER = Object.keys(PROMPT_TEMPLATES.expense.slots)

export const LINE_DETAILS = ["location", "people"]

export const TEXT_MAX = { note: 160, receipt: 20, firm: 100 }

export function lineRuns(ids, active) {
  return ids.map((id, i) => {
    const open = id === active
    return {
      open,
      first: open || i === 0 || ids[i - 1] === active,
      last: open || i === ids.length - 1 || ids[i + 1] === active,
    }
  })
}

export function missingFields(errors) {
  const bad = Object.keys(errors ?? {})
  return ORDER.filter((name) => bad.includes(name))
}

export function filledDetails(values, names = LINE_DETAILS) {
  return names
    .filter((n) => values?.[n] !== undefined && String(values[n]).trim() !== "")
    .map((n) => [n, String(values[n]).trim()])
}

const lists = new Map()

export function listText(locale, items, style = "long") {
  const key = `${locale}|${style}`
  let format = lists.get(key)
  if (!format) {
    format = new Intl.ListFormat(bcp47(locale), { type: "conjunction", style })
    lists.set(key, format)
  }
  return format.format(items)
}

const AMOUNT = { minimumFractionDigits: 2, maximumFractionDigits: 2, numberingSystem: "latn" }

export function amountText(raw, locale) {
  const n = parseAmount(raw, locale)
  return n == null ? null : getNumberFormat(locale, AMOUNT).format(n)
}
