import { useCallback, useState } from "react"
import { compressImageFile } from "@/lib/copilot"
import { OWN, defaultTitle, headChanged, initialHead, titleName, titleOf } from "@/lib/expenseHead"
import { applySlot, initialValues, restoreValues } from "@/lib/promptTemplates"
import {
  FORM_TEMPLATE,
  expenseMessage,
  formErrors,
  newExpenseRow,
  packReceipts,
  requestMessage,
  valuesChanged,
} from "@/lib/requestForm"
import { useLocale } from "@/hooks/useLocale"
import { useExpenseRows } from "./useExpenseRows"

const count = (errors) => Object.keys(errors).length

export function useRequestForm(
  kind,
  {
    owners = [],
    selfName = "",
    ownCompany = "",
    columns = [],
    check = null,
    initial = null,
    preset = false,
  } = {},
) {
  const { t, locale } = useLocale()
  const key = FORM_TEMPLATE[kind]
  const [start] = useState(() => {
    const blank = initialValues(key)
    const values =
      preset && initial?.values ? { ...blank, ...restoreValues(key, initial.values) } : blank
    return { values, row: newExpenseRow("start").values }
  })
  const [values, setValues] = useState(() =>
    initial?.values ? { ...start.values, ...restoreValues(key, initial.values) } : start.values,
  )
  const [tried, setTried] = useState(false)
  const [triedRows, setTriedRows] = useState(() => new Set())
  const [openDate, setOpenDate] = useState(null)
  const expense = useExpenseRows(initial)
  const { rows } = expense
  const [head, setHeadState] = useState(() =>
    initial?.head ? { ...initialHead(), ...initial.head } : initialHead(ownCompany),
  )
  const [companyFrom, setCompanyFrom] = useState(ownCompany)
  if (ownCompany && ownCompany !== companyFrom && !initial?.head) {
    setCompanyFrom(ownCompany)
    setHeadState((h) => (h.company === OWN ? { ...h, company: ownCompany } : h))
  }
  const setHead = useCallback((patch) => setHeadState((h) => ({ ...h, ...patch })), [])
  const titleDefault = defaultTitle(
    t,
    locale,
    rows[0]?.values.date,
    titleName(head, owners, selfName),
  )

  const setSlot = (name, value) => {
    const next = applySlot(key, values, name, value)
    setValues(next.values)
    if (next.open) setOpenDate(next.open)
  }
  const setRange = (from, to) => setValues((v) => ({ ...v, start: from, end: to }))
  const patch = (next) => setValues((v) => ({ ...v, ...next }))
  const addSlot = (field) => setValues((v) => ({ ...v, [field.name]: field.slot.addDefault(v) }))
  const removeSlot = (name) =>
    setValues((v) => {
      const next = { ...v }
      delete next[name]
      return next
    })

  const isExpense = kind === "expense"
  const dirty = isExpense
    ? headChanged(head, initialHead(ownCompany)) ||
      rows.length > 1 ||
      expense.receipts.length > 0 ||
      rows.some((r) => valuesChanged(start.row, r.values))
    : valuesChanged(start.values, values)
  const errors = isExpense ? null : { ...check?.(values), ...formErrors(key, values) }
  const rowErrors = isExpense ? rows.map((r) => formErrors("expense", r.values)) : null
  const invalid = isExpense ? rowErrors.reduce((n, e) => n + count(e), 0) : count(errors)
  const shownRows = isExpense ? rows.map((r, i) => (triedRows.has(r.id) ? rowErrors[i] : {})) : null
  const shown = isExpense ? shownRows.reduce((n, e) => n + count(e), 0) : invalid

  const build = () => {
    if (invalid) {
      setTried(true)
      if (isExpense) {
        setTriedRows(new Set(rows.map((r) => r.id)))
        const at = rowErrors.findIndex((e) => count(e))
        if (!count(rowErrors[rows.findIndex((r) => r.id === expense.active)] ?? {}))
          expense.activate(rows[at].id)
        rowErrors.forEach((e, i) => {
          if (Object.keys(e).some((k) => !columns.includes(k)))
            expense.showDetails(rows[i].id, true)
        })
      }
      return null
    }
    if (!isExpense)
      return Promise.resolve({ text: requestMessage(t, locale, key, values), files: [] })
    const list = expense.receipts
    return packReceipts(
      list.map((f) => f.file),
      (n) => t("selfService.form.receiptFile", { n }),
      (file, i) => compressImageFile(file, { rotate: list[i]?.rotate ?? 0 }),
    ).then(({ names, files }) => ({
      text: expenseMessage(t, locale, rows, names, {
        owner: owners.find((o) => o.email === head.owner) ?? null,
        company: head.company,
        title: titleOf(head, titleDefault),
      }),
      files,
    }))
  }

  return {
    key,
    values,
    setSlot,
    setRange,
    patch,
    addSlot,
    removeSlot,
    expense,
    head,
    setHead,
    defaultTitle: titleDefault,
    openDate,
    setOpenDate,
    errors: tried ? errors : null,
    rowErrors: tried ? shownRows : null,
    invalid: tried ? shown : 0,
    dirty,
    build,
    snapshot: () => (isExpense ? { head, rows: rows.map((r) => r.values) } : { values }),
    resetTried: () => {
      setTried(false)
      setTriedRows(new Set())
    },
  }
}
