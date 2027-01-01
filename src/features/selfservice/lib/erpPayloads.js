import { ADVANCE_PURPOSES, COMPANIES, EXPENSE_CATEGORY_PAIRS } from "@/data/hrValues"
import { OWN, SELF } from "@/lib/expenseHead"
import { ymd } from "@/lib/leaveDays"
import { parseAmount } from "@/lib/requestForm"


export const YES = 200000001
export const NOT_SUBMITTED = 200000000
export const LOCATION_VALUE = Object.freeze({ abroad: 200000000, domestic: 200000001 })
export const PAYMENT_VALUE = Object.freeze({ bank: 200000000, cash: 200000001 })
export const UNDOCUMENTED_VALUE = Object.freeze({ documented: 200000000, undocumented: 200000001 })

export const LEAVE_KIND_CODE = Object.freeze({
  annual: "TR01",
  excuse: "TR08",
  sick: "TR09",
  paternity: "TR03",
  maternity: "TR04",
  marriage: "TR07",
  bereavement: "TR13",
  unpaid: "TR12",
})

export const LEAVE_NOTE = "İzin talep ediyorum."
export const ADVANCE_NOTE = "İş avansı talep ediyorum."
export const EXPENSE_WF_NOTE = "TYRO WF"
const SOURCE_COMPANY = "TYIK"
const WF_COMPANY = SOURCE_COMPANY.toLowerCase()

export const LIMITS = Object.freeze({
  explanation: 100,
  firm: 100,
  receipt: 20,
  costType: 30,
  people: 60,
  purpose: 60,
  destination: 255,
})

const err = (key, vars) => ({ key, vars })
const text = (v) => String(v ?? "").trim()
const len = (v) => [...text(v)].length

export function dayOf(value) {
  if (value instanceof Date && !Number.isNaN(value.getTime())) return ymd(value)
  const m = /^(\d{4}-\d{2}-\d{2})/.exec(text(value))
  return m ? m[1] : null
}

export function costTypeOf(title) {
  const pair = EXPENSE_CATEGORY_PAIRS.find(([t, v]) => t === title || v === title)
  return pair ? [...pair[1]].slice(0, LIMITS.costType).join("") : null
}

export function locationOf(title, given) {
  const value = EXPENSE_CATEGORY_PAIRS.find(([t]) => t === title)?.[1] ?? ""
  const hay = `${title ?? ""} ${value}`.toLowerCase()
  if (hay.includes("yurtdışı") || hay.includes("y.dışı")) return "abroad"
  if (hay.includes("yurtiçi") || hay.includes("y.içi")) return "domestic"
  return given === "abroad" ? "abroad" : "domestic"
}

export function leavePayload({ values, email }) {
  const errors = []
  const code = LEAVE_KIND_CODE[values?.kind]
  const start = dayOf(values?.start)
  const end = dayOf(values?.end)
  if (!text(email)) errors.push(err("selfService.erp.err.noWorker"))
  if (!code) errors.push(err("selfService.erp.err.leaveKind"))
  if (!start || !end || start > end) errors.push(err("selfService.erp.err.dates"))
  const half = values?.half === "am" || values?.half === "pm" ? values.half : null
  if (half && start && end && start !== end) errors.push(err("selfService.erp.err.halfRange"))
  if (errors.length) return { ok: false, errors }
  return {
    ok: true,
    code,
    kind: values.kind,
    record: {
      type: code,
      dataArea: SOURCE_COMPANY,
      note: LEAVE_NOTE,
      email: text(email),
      start: start,
      end: end,
      workflow: YES,
      ...(half ? { half } : {}),
    },
  }
}

export function expenseLine(values, locale, n, categoryOf = null) {
  const errors = []
  const picked = categoryOf?.(values?.category) ?? null
  const costType = picked ? picked.value : costTypeOf(values?.category)
  const date = dayOf(values?.date)
  const amount = parseAmount(values?.amount, locale)
  const currency = text(values?.currency || "TRY").toUpperCase()
  const note = text(values?.note)
  const firm = text(values?.firm)
  const receipt = text(values?.receipt)
  if (!costType) errors.push(err("selfService.erp.err.category", { n }))
  if (!date) errors.push(err("selfService.erp.err.date", { n }))
  if (amount == null || amount <= 0) errors.push(err("selfService.erp.err.amount", { n }))
  if (!receipt) errors.push(err("selfService.erp.err.receipt", { n }))
  if (!firm) errors.push(err("selfService.erp.err.firm", { n }))
  if (len(note) > LIMITS.explanation)
    errors.push(err("selfService.erp.err.tooLong.note", { n, max: LIMITS.explanation }))
  if (len(firm) > LIMITS.firm)
    errors.push(err("selfService.erp.err.tooLong.firm", { n, max: LIMITS.firm }))
  if (len(receipt) > LIMITS.receipt)
    errors.push(err("selfService.erp.err.tooLong.receipt", { n, max: LIMITS.receipt }))
  if (errors.length) return { ok: false, errors }
  const people = Number.parseInt(text(values?.people), 10)
  const location = picked?.location ?? locationOf(values?.category, values?.location)
  return {
    ok: true,
    location,
    record: {
      costType: costType,
      date: date,
      amount: amount,
      currency: currency,
      receipt: receipt,
      locationValue: LOCATION_VALUE[location],
      explanation: note,
      firm: firm,
      people: String(Number.isFinite(people) && people >= 1 ? people : 1),
      ...(text(values?.costCenter) ? { costCenter: text(values.costCenter) } : {}),
      ...(text(values?.department) ? { department: text(values.department) } : {}),
    },
  }
}

export function expensePayloads({
  rows,
  head,
  title,
  email,
  locale,
  today = new Date(),
  categoryOf = null,
}) {
  const errors = []
  const owner = !head?.owner || head.owner === SELF ? text(email) : text(head.owner)
  const company = !head?.company || head.company === OWN ? "" : text(head.company)
  const desc = text(title)
  if (!owner) errors.push(err("selfService.erp.err.noWorker"))
  if (company && !COMPANIES[company]) errors.push(err("selfService.erp.err.company"))
  if (!desc) errors.push(err("selfService.erp.err.title"))
  if (len(desc) > LIMITS.explanation)
    errors.push(err("selfService.erp.err.tooLong.title", { max: LIMITS.explanation }))
  if (!rows?.length) errors.push(err("selfService.erp.err.noLines"))
  const lines = []
  ;(rows ?? []).forEach((r, i) => {
    const line = expenseLine(r.values ?? r, locale, i + 1, categoryOf)
    if (line.ok) lines.push(line)
    else errors.push(...line.errors)
  })
  if (errors.length) return { ok: false, errors }
  return {
    ok: true,
    owner,
    onBehalf: Boolean(head?.owner && head.owner !== SELF),
    company,
    lines,
    header: {
      date: ymd(today),
      status: NOT_SUBMITTED,
      explanation: desc,
      email: owner,
      sourceCompany: SOURCE_COMPANY,
      targetCompany: company,
    },
    workflow: (expNumber) => ({
      number: expNumber,
      note: EXPENSE_WF_NOTE,
      dataArea: WF_COMPANY,
    }),
  }
}

export function advancePayload({ values, email, locale }) {
  const errors = []
  const date = dayOf(values?.date)
  const amount = parseAmount(values?.amount, locale)
  const purpose = ADVANCE_PURPOSES[values?.purpose]
  const destination = text(values?.destination)
  const company = text(values?.company)
  if (!text(email)) errors.push(err("selfService.erp.err.noWorker"))
  if (!date) errors.push(err("selfService.erp.err.date", { n: 1 }))
  if (amount == null || amount <= 0) errors.push(err("selfService.erp.err.amount", { n: 1 }))
  if (!purpose) errors.push(err("selfService.erp.err.purpose"))
  if (!destination) errors.push(err("selfService.erp.err.destination"))
  if (!COMPANIES[company]) errors.push(err("selfService.erp.err.company"))
  if (errors.length) return { ok: false, errors }
  const payment = PAYMENT_VALUE[values?.payment] ? values.payment : "bank"
  const document = UNDOCUMENTED_VALUE[values?.document] ? values.document : "documented"
  return {
    ok: true,
    purpose: values.purpose,
    payment,
    document,
    record: {
      dataArea: SOURCE_COMPANY,
      email: text(email),
      date: date,
      amount: amount,
      currency: text(values?.currency || "TRY").toUpperCase(),
      purpose: purpose,
      destination: destination,
      targetCompany: company,
      paymentMode: PAYMENT_VALUE[payment],
      note: ADVANCE_NOTE,
      undocumented: UNDOCUMENTED_VALUE[document],
      workflow: YES,
    },
  }
}
