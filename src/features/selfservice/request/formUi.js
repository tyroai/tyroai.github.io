import { PROMPT_TEMPLATES } from "@/lib/promptTemplates"

export const CONTROL =
  "req-ctl flex h-10 w-full min-w-0 items-center gap-2 rounded-xl border border-border bg-background px-3 text-start text-[0.875rem] text-foreground shadow-xs transition-[border-color,box-shadow] hover:border-foreground/25 focus-visible:border-brand/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/25 aria-invalid:border-destructive/70 aria-invalid:ring-2 aria-invalid:ring-destructive/15 pointer-coarse:h-11"

export const LABEL = "mb-2 flex items-center gap-1 text-[0.8125rem] font-medium text-foreground"

export const ERROR = "mt-1.5 text-[0.75rem] font-medium leading-snug text-danger-ink"

export const capFirst = (s, locale) =>
  s ? String(s).charAt(0).toLocaleUpperCase(locale) + String(s).slice(1) : s

export const columnLabel = (t, locale, id) => capFirst(t(`myspace.slot.${id}`), locale)

const PEOPLE = PROMPT_TEMPLATES.expense.slots.people

export function errorText(t, slot, error) {
  if (!error) return null
  if (error === "order") return t("selfService.form.err.order")
  if (error === "amount")
    return t(slot === PEOPLE ? "selfService.form.err.people" : "selfService.form.err.amount")
  if (error === "overlap") return t("selfService.form.err.overlap")
  if (slot.type === "date") return t("selfService.form.err.date")
  if (slot.type === "choice") return t("selfService.form.err.choice")
  if (slot.type === "amount") return t("selfService.form.err.amountEmpty")
  return t("selfService.form.err.text")
}

export const isWide = (field) => Boolean(field.slot.describe) || field.name === "note"

export function focusSoon(selector) {
  requestAnimationFrame(() => document.querySelector(selector)?.focus())
}

export const fieldSelector = (idBase, name) => `#${CSS.escape(`${idBase}-${name}`)}`

export function focusExpenseRow(idBase, id) {
  if (!id) return
  requestAnimationFrame(() => {
    const el = document.getElementById(`${idBase}-${id}`)
    el?.scrollIntoView({ block: "nearest" })
    el?.querySelector("[data-cell='category'] button")?.focus()
  })
}

export const keepEscape = (e) => {
  if (e.target?.closest?.("[data-morph-open]")) e.preventDefault()
  else e.stopPropagation()
}
