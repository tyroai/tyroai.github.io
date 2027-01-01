import {
  ADVANCE_PURPOSES,
  COMPANIES,
  COMPANY_CODES,
  CURRENCIES,
  EXPENSE_CATEGORIES,
} from "@/data/hrValues"
import { ADVANCE_LOCATIONS, matchLocation } from "@/lib/advanceLocations"
import { getDateTimeFormat } from "@/lib/intl-cache"

export { ADVANCE_LOCATIONS }

export const LEAVE_KINDS = [
  "annual",
  "excuse",
  "sick",
  "paternity",
  "maternity",
  "marriage",
  "bereavement",
  "unpaid",
]

export const PROMPT_TEMPLATES = {
  leaveRequest: {
    slots: {
      start: { type: "date", required: true },
      end: { type: "date", required: true, after: "start" },
      kind: {
        type: "choice",
        options: LEAVE_KINDS,
        default: "annual",
        optionKey: "myspace.leave.",
      },
      half: {
        type: "choice",
        options: ["am", "pm"],
        optionKey: "myspace.half.",
        addable: true,
        addDefault: () => "pm",
        clause: "myspace.clause.half",
      },
    },
  },
  expense: {
    slots: {
      date: { type: "date", required: true, default: "today" },
      amount: { type: "amount", required: true },
      currency: { type: "choice", options: CURRENCIES, default: "TRY" },
      category: { type: "choice", options: EXPENSE_CATEGORIES, required: true, search: true },
      note: { type: "text", addable: true, addDefault: () => "", clause: "myspace.clause.note" },
      receipt: {
        type: "text",
        addable: true,
        addDefault: () => "",
        clause: "myspace.clause.receipt",
      },
      firm: { type: "text", addable: true, addDefault: () => "", clause: "myspace.clause.firm" },
      location: {
        type: "choice",
        options: ["domestic", "abroad"],
        optionKey: "myspace.location.",
        addable: true,
        addDefault: (v) => (/yurtdışı/i.test(v.category ?? "") ? "abroad" : "domestic"),
        clause: "myspace.clause.location",
      },
      people: {
        type: "amount",
        addable: true,
        addDefault: () => "1",
        clause: "myspace.clause.people",
      },
      company: {
        type: "choice",
        options: ["own", ...COMPANY_CODES],
        labels: { own: "myspace.company.own" },
        search: true,
        describe: (c) => COMPANIES[c],
        addable: true,
        addDefault: () => "own",
        clause: "myspace.clause.company",
      },
    },
  },
  advance: {
    slots: {
      date: { type: "date", required: true, default: "today" },
      amount: { type: "amount", required: true },
      currency: { type: "choice", options: CURRENCIES, default: "TRY" },
      purpose: {
        type: "choice",
        options: Object.keys(ADVANCE_PURPOSES),
        default: "business",
        optionKey: "myspace.purpose.",
      },
      destination: {
        type: "choice",
        required: true,
        options: ADVANCE_LOCATIONS,
        search: true,
        restore: matchLocation,
      },
      company: {
        type: "choice",
        options: COMPANY_CODES,
        required: true,
        search: true,
        describe: (c) => COMPANIES[c],
      },
      payment: {
        type: "choice",
        options: ["bank", "cash"],
        default: "bank",
        optionKey: "myspace.payment.",
      },
      document: {
        type: "choice",
        options: ["documented", "undocumented"],
        default: "undocumented",
        optionKey: "myspace.document.",
      },
    },
  },
}

export function isValidAmount(value) {
  const v = String(value ?? "").trim()
  return /^[\d\s.,]+$/.test(v) && /[1-9]/.test(v)
}

export function isSlotEmpty(slot, value) {
  if (!slot) return true
  if (slot.type === "amount") return !isValidAmount(value)
  if (slot.type === "text") return !String(value ?? "").trim()
  return value == null || value === ""
}

export function optionLabel(t, slot, option) {
  if (slot?.labels?.[option]) return t(slot.labels[option])
  return slot?.optionKey ? t(`${slot.optionKey}${option}`) : String(option)
}

export const isTemplate = (key) => Object.hasOwn(PROMPT_TEMPLATES, key)

export function initialValues(key) {
  const out = {}
  for (const [name, slot] of Object.entries(PROMPT_TEMPLATES[key]?.slots ?? {})) {
    if (slot.default === "today") {
      const d = new Date()
      d.setHours(0, 0, 0, 0)
      out[name] = d
    } else if (slot.default != null) out[name] = slot.default
  }
  return out
}

export function restoreValues(key, values) {
  const out = { ...values }
  for (const [name, slot] of Object.entries(PROMPT_TEMPLATES[key]?.slots ?? {})) {
    if (!slot.restore || out[name] === undefined) continue
    const value = slot.restore(out[name])
    if (value == null) delete out[name]
    else out[name] = value
  }
  return out
}

export function templateParts(str) {
  const out = []
  const re = /\{(\w+)\}/g
  let last = 0
  let m
  while ((m = re.exec(str))) {
    if (m.index > last) out.push({ text: str.slice(last, m.index) })
    out.push({ slot: m[1] })
    last = re.lastIndex
  }
  if (last < str.length) out.push({ text: str.slice(last) })
  return out
}

export function firstMissing(key, parts, values) {
  const slots = PROMPT_TEMPLATES[key]?.slots ?? {}
  for (const p of parts) {
    if (p.slot && slots[p.slot]?.required && isSlotEmpty(slots[p.slot], values[p.slot]))
      return p.slot
  }
  return null
}

export function presetValues(key, preset) {
  const slots = PROMPT_TEMPLATES[key]?.slots ?? {}
  const out = initialValues(key)
  for (const [name, value] of Object.entries(preset ?? {})) {
    if (slots[name]?.options?.includes(value)) out[name] = value
  }
  return out
}

export function applySlot(key, values, name, value) {
  const slots = PROMPT_TEMPLATES[key]?.slots ?? {}
  const next = { ...values, [name]: value }
  for (const [other, def] of Object.entries(slots)) {
    if (def.after === name && next[other] && value && next[other] < value) delete next[other]
  }
  let open = null
  if (slots[name]?.type === "date") {
    const after = Object.entries(slots).find(
      ([n, d]) => d.type === "date" && d.after === name && next[n] == null,
    )
    if (after) open = after[0]
  }
  return { values: next, open }
}

export function missingSlot(t, key, values) {
  const name = firstMissing(key, templateParts(t(`myspace.prompt.${key}`)), values)
  if (!name) return null
  const type = PROMPT_TEMPLATES[key].slots[name]?.type
  return { name, focus: type === "amount" || type === "text" }
}

const OPTS_DAY = { day: "numeric", month: "long", year: "numeric" }

export function slotText(t, locale, key, name, value) {
  const slot = PROMPT_TEMPLATES[key]?.slots?.[name]
  if (!slot || isSlotEmpty(slot, value)) return null
  if (slot.type === "date") return getDateTimeFormat(locale, OPTS_DAY).format(value)
  if (slot.type === "choice") return optionLabel(t, slot, value)
  return String(value).trim()
}

export function composeTemplate(t, locale, key, values, prompt = `myspace.prompt.${key}`, extra) {
  const vars = { ...extra }
  for (const [name, slot] of Object.entries(PROMPT_TEMPLATES[key]?.slots ?? {})) {
    const text = slotText(t, locale, key, name, values[name])
    if (slot.clause) vars[name] = text == null ? "" : t(slot.clause, { value: text })
    else vars[name] = text ?? `[${t(`myspace.slot.${name}`)}]`
  }
  return t(prompt, vars)
}
