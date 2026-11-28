import { useMemo } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import ArrowDown01Icon from "@hugeicons/core-free-icons/ArrowDown01Icon"
import CalendarCheckIn01Icon from "@hugeicons/core-free-icons/CalendarCheckIn01Icon"
import CalendarCheckOut01Icon from "@hugeicons/core-free-icons/CalendarCheckOut01Icon"
import LockIcon from "@hugeicons/core-free-icons/LockIcon"
import { useLocale } from "@/hooks/useLocale"
import { optionLabel } from "@/lib/promptTemplates"
import { cn } from "@/lib/utils"
import { HeadPicker } from "../expense/head/HeadPicker"
import { FieldTile } from "../field/FieldTile"
import { fieldState } from "../field/fieldState"
import { IconTile } from "../field/IconTile"
import { leaveKindLook } from "../field/leaveKinds"
import { ERROR, capFirst, errorText } from "../formUi"
import { HalfDayField } from "./HalfDayField"
import { shortDay } from "./leaveText"

const ENDS = [
  { name: "start", icon: CalendarCheckIn01Icon },
  { name: "end", icon: CalendarCheckOut01Icon },
]

/**
 * İzin formunun dört alanı karo olarak: tür (kendi ikonu ve tonuyla; basınca ikonlu liste) ·
 * süre (tam gün · öğleden önce · öğleden sonra) · başlangıç · bitiş. Uç karoları takvimin hangi
 * ucu seçtiğini gösterir (`active`, marka çerçevesi); boş uç hafif kırmızı, dolu uçta ✓. Geniş
 * sütunda dördü tek satırda, darda ikişerli (tür · süre, başlangıç · bitiş).
 */
export function LeaveFields({ idBase, fields, values, errors, onKind, onHalf, active, onActive }) {
  const { t, locale } = useLocale()
  const kindSlot = fields.kind.slot
  const options = useMemo(
    () =>
      kindSlot.options.map((k) => {
        const look = leaveKindLook(k)
        return {
          value: k,
          label: capFirst(optionLabel(t, kindSlot, k), locale),
          icon: <IconTile icon={look.icon} tone={look.tone} size="sm" />,
        }
      }),
    [t, locale, kindSlot],
  )
  const kindId = `${idBase}-kind`
  const kind = values.kind
  const look = leaveKindLook(kind)
  const label = (name) => capFirst(t(`myspace.slot.${name}`), locale)

  return (
    <div className="grid grid-cols-2 gap-3 @[40rem]/fields:grid-cols-[minmax(0,1.2fr)_minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)]">
      <div className="min-w-0">
        <HeadPicker
          labelId={`${kindId}-label`}
          options={options}
          value={kind}
          onPick={onKind}
          className="w-[max(var(--radix-popover-trigger-width),16rem)]"
        >
          {(open) => (
            <FieldTile
              id={kindId}
              icon={look.icon}
              tone={look.tone}
              swap={kind}
              label={label("kind")}
              labelId={`${kindId}-label`}
              value={options.find((o) => o.value === kind)?.label}
              valueId={`${kindId}-value`}
              placeholder={t("selfService.form.choose")}
              state={fieldState({ filled: Boolean(kind), error: errors?.kind })}
              open={open}
              aria-labelledby={`${kindId}-label ${kindId}-value`}
              trailing={
                <HugeiconsIcon
                  icon={ArrowDown01Icon}
                  aria-hidden="true"
                  strokeWidth={2}
                  className={cn(
                    "size-4 shrink-0 text-muted-foreground transition-transform duration-200 motion-reduce:transition-none",
                    open && "rotate-180",
                  )}
                />
              }
            />
          )}
        </HeadPicker>
      </div>
      <div className="min-w-0">
        <HalfDayField idBase={idBase} value={values.half} onPick={onHalf} />
      </div>
      {ENDS.map(({ name, icon }) => {
        const id = `${idBase}-${name}`
        const err = errorText(t, fields[name].slot, errors?.[name])
        const value = values[name]
        const empty =
          name === "end" && values.start ? "selfService.leave.pickEnd" : "selfService.form.pickDate"
        // Yarım günde bitiş başlangıcın kendisi: düğme değil, kilitli değer.
        const locked = name === "end" && Boolean(values.half)
        const lockNote = locked ? t("selfService.leave.endLocked") : null
        return (
          <div key={name} className="min-w-0">
            <FieldTile
              id={id}
              as={locked ? "div" : "button"}
              icon={icon}
              label={label(name)}
              labelId={`${id}-label`}
              value={value ? shortDay(value, locale) : null}
              valueId={`${id}-value`}
              placeholder={t(empty)}
              state={fieldState({ filled: Boolean(value), required: true, error: err })}
              active={!locked && active === name}
              onClick={locked ? undefined : () => onActive(name)}
              title={lockNote ?? undefined}
              className={locked ? "cursor-default" : undefined}
              trailing={
                locked ? (
                  <>
                    <HugeiconsIcon
                      icon={LockIcon}
                      aria-hidden="true"
                      strokeWidth={2}
                      className="size-4 shrink-0 text-muted-foreground"
                    />
                    <span id={`${id}-lock`} className="sr-only">
                      {lockNote}
                    </span>
                  </>
                ) : null
              }
              role={locked ? "group" : undefined}
              aria-labelledby={`${id}-label ${id}-value`}
              aria-pressed={locked ? undefined : active === name}
              aria-invalid={locked ? undefined : Boolean(err)}
              aria-describedby={
                [err && `${id}-error`, locked && `${id}-lock`].filter(Boolean).join(" ") ||
                undefined
              }
            />
            {err && (
              <p id={`${id}-error`} className={ERROR}>
                {err}
              </p>
            )}
          </div>
        )
      })}
    </div>
  )
}
