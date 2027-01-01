import { useState } from "react"
import { useLocale } from "@/hooks/useLocale"
import { TEXT_MAX } from "@/features/selfservice/lib/expenseLine"
import { PROMPT_TEMPLATES } from "@/lib/promptTemplates"
import { asciiDigits, isFormRequired } from "@/lib/requestForm"
import { cn } from "@/lib/utils"
import { CategorySelect } from "./expense/history/CategorySelect"
import { AmountControl } from "./expense/table/AmountControl"
import { fieldState, isFilled } from "./field/fieldState"
import { CONTROL, ERROR, capFirst, errorText } from "./formUi"
import { ReadMark } from "./expense/receipts/readMarks"
import { DateField } from "./PickerFields"
import { SlotSelect } from "./SlotSelect"

const SLOTS = PROMPT_TEMPLATES.expense.slots
const need = (id) => id !== "date" && isFormRequired("expense", id)
const SHORT_DATE = { day: "numeric", month: "short", year: "numeric" }
const PANEL = { category: [380, "start"], location: [190, "start"] }
const TEXT = {
  note: { maxLength: TEXT_MAX.note, spellCheck: true, autoCapitalize: "sentences" },
  receipt: { maxLength: TEXT_MAX.receipt, autoCapitalize: "characters", autoCorrect: "off" },
  firm: { maxLength: TEXT_MAX.firm, spellCheck: true, autoCapitalize: "words" },
  people: { maxLength: 3, numeric: true },
}

export function ExpenseCell({
  id,
  row,
  base,
  rowName,
  values = row.values,
  errors,
  onSet,
  onPopover,
  start = false,
  variant = "grid",
}) {
  const { t, locale } = useLocale()
  const grid = variant === "grid"
  const slot = SLOTS[id]
  const err = errorText(t, slot, errors?.[id])
  const cellId = `${base}-${id}`
  const state =
    grid && need(id)
      ? fieldState({ filled: isFilled(values[id]), required: true, error: err })
      : null
  const common = { id: cellId, labelId: `${cellId}-label`, error: err, errorId: `${cellId}-error` }
  const set = (value) => onSet(id, value)

  let control
  if (id === "amount") {
    control = (
      <AmountControl
        base={base}
        values={values}
        rowName={rowName}
        err={err}
        errors={errors}
        onSet={onSet}
      />
    )
  } else if (slot.type === "date") {
    control = (
      <DateControl common={common} value={values.date} onPick={set} onOpenChange={onPopover} />
    )
  } else if (slot.type === "choice") {
    const [width, align] = PANEL[id] ?? [220, "start"]
    const Select = id === "category" ? CategorySelect : SlotSelect
    control = (
      <Select
        {...common}
        label={rowName}
        name={id}
        slot={slot}
        value={values[id] ?? slot.addDefault?.(values) ?? null}
        onPick={set}
        panelWidth={width}
        align={align}
        placeholder={
          grid && id === "category" ? (
            <span className="text-foreground/70">{t("selfService.expense.grid.todoCategory")}</span>
          ) : undefined
        }
      />
    )
  } else {
    const opt = TEXT[id] ?? TEXT.note
    control = (
      <input
        id={cellId}
        type="text"
        autoComplete="off"
        data-cell={id}
        value={values[id] ?? (id === "people" ? "1" : "")}
        onChange={(e) => set(opt.numeric ? asciiDigits(e.target.value) : e.target.value)}
        inputMode={opt.numeric ? "numeric" : undefined}
        maxLength={opt.maxLength}
        spellCheck={opt.spellCheck ?? false}
        placeholder={id === "people" ? "1" : grid ? "—" : undefined}
        aria-labelledby={`${cellId}-label`}
        aria-invalid={err ? true : undefined}
        aria-describedby={err ? `${cellId}-error` : undefined}
        className={cn(
          CONTROL,
          "no-ios-zoom placeholder:text-muted-foreground/70",
          opt.numeric && "tabular-nums",
          opt.numeric && grid && "text-end",
        )}
      />
    )
  }

  return (
    <div
      data-cell={id}
      data-row-start={start ? "" : undefined}
      data-field={state ?? undefined}
      title={grid && id === "category" ? (values.category ?? undefined) : undefined}
      className={cn("relative min-w-0 has-[[data-morph-open]]:z-30", grid && "xg-cell")}
    >
      <span id={`${cellId}-label`} className="sr-only">
        {rowName} · {capFirst(t(`myspace.slot.${id}`), locale)}
      </span>
      {control}
      { }
      <ReadMark
        rowId={row.id}
        field={id}
        value={values[id]}
        className="pointer-events-auto absolute -end-1 -top-1.5 z-10 ring-2 ring-card"
      />
      {err && (
        <p id={`${cellId}-error`} className={cn(ERROR, "px-1")}>
          {err}
        </p>
      )}
    </div>
  )
}

function DateControl({ common, value, onPick, onOpenChange }) {
  const [open, setOpen] = useState(false)
  const change = (next) => {
    setOpen(next)
    onOpenChange?.(next)
  }
  return (
    <DateField
      {...common}
      value={value}
      onPick={onPick}
      format={SHORT_DATE}
      open={open}
      onOpenChange={change}
    />
  )
}
