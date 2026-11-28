import { useMemo, useState } from "react"
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { useLocale } from "@/hooks/useLocale"
import { localDayKey } from "@/lib/todo"
import { slotStarts } from "./lib/planSuggest"
import { clock, dayShort, loadText, weekdayShort } from "./lib/planText"
import "./slotPicker.css"

const DURATIONS = [30, 60, 90, 120]

/**
 * Saat seçici: gün, süre ve o günün boş başlangıç saatleri. Seçilen saat `onPick(start, end)` ile
 * döner; takvime yazmak çağıranın işi. `days`: seçilebilir günler (geçmiş günler çizilmez).
 */
export function SlotPicker({
  children,
  events,
  days,
  now,
  day,
  minutes = 60,
  onPick,
  // Dışarıdan açma (menü öğesi): çocuk tetik değil, kartın yaslandığı çapa olur.
  open: openProp,
  onOpenChange,
}) {
  const { t, locale } = useLocale()
  const [openState, setOpenState] = useState(false)
  const controlled = openProp !== undefined
  const open = controlled ? openProp : openState
  const setOpen = controlled ? onOpenChange : setOpenState
  const todayKey = localDayKey(now)
  const choices = useMemo(() => days.filter((d) => localDayKey(d) >= todayKey), [days, todayKey])
  const [dayKey, setDayKey] = useState(null)
  const [length, setLength] = useState(minutes)
  const picked =
    choices.find((d) => localDayKey(d) === dayKey) ??
    choices.find((d) => day && localDayKey(d) === localDayKey(day)) ??
    choices[0]
  const starts = useMemo(
    () =>
      open && picked
        ? slotStarts(events, picked, localDayKey(picked) === todayKey ? now : null, length)
        : [],
    [open, picked, events, todayKey, now, length],
  )
  const pick = (start) => {
    setOpen(false)
    onPick(start, new Date(start.getTime() + length * 60_000))
  }
  return (
    <Popover open={open} onOpenChange={setOpen}>
      {controlled ? (
        <PopoverAnchor asChild>{children}</PopoverAnchor>
      ) : (
        <PopoverTrigger asChild>{children}</PopoverTrigger>
      )}
      <PopoverContent align="end" className="sp" aria-label={t("plan.slot.title")}>
        <p className="sp-title">{t("plan.slot.title")}</p>
        <div className="sp-sec">
          <span className="sp-h">{t("plan.slot.day")}</span>
          <div className="sp-chips" role="group" aria-label={t("plan.slot.day")}>
            {choices.map((d) => {
              const key = localDayKey(d)
              return (
                <button
                  key={key}
                  type="button"
                  className="sp-chip"
                  aria-pressed={picked === d}
                  onClick={() => setDayKey(key)}
                >
                  {key === todayKey
                    ? t("plan.week.today")
                    : `${weekdayShort(d, locale)} ${dayShort(d, locale)}`}
                </button>
              )
            })}
          </div>
        </div>
        <div className="sp-sec">
          <span className="sp-h">{t("plan.slot.duration")}</span>
          <div className="sp-chips" role="group" aria-label={t("plan.slot.duration")}>
            {DURATIONS.map((m) => (
              <button
                key={m}
                type="button"
                className="sp-chip"
                aria-pressed={length === m}
                onClick={() => setLength(m)}
              >
                {loadText(t, m)}
              </button>
            ))}
          </div>
        </div>
        <div className="sp-sec">
          <span className="sp-h">{t("plan.slot.times")}</span>
          {starts.length ? (
            <div className="sp-times" role="group" aria-label={t("plan.slot.times")}>
              {starts.map((s) => (
                <button key={s.getTime()} type="button" className="sp-time" onClick={() => pick(s)}>
                  {clock(s, locale)}
                </button>
              ))}
            </div>
          ) : (
            <p className="sp-none">{t("plan.slot.none")}</p>
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}
