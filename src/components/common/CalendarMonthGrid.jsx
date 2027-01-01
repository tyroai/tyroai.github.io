import { useEffect, useMemo, useRef, useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import ArrowDown01Icon from "@hugeicons/core-free-icons/ArrowDown01Icon"
import ArrowLeft01Icon from "@hugeicons/core-free-icons/ArrowLeft01Icon"
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon"
import { useLocale } from "@/hooks/useLocale"
import { getDateTimeFormat } from "@/lib/intl-cache"
import { addDays, startOfDay } from "@/lib/leaveDays"
import { cn } from "@/lib/utils"
import { FIRST_DAY } from "@/lib/weekStart"

const OPTS_MONTH_YEAR = { month: "long", year: "numeric" }
const OPTS_WEEKDAY_NARROW = { weekday: "narrow" }
const OPTS_DAY_FULL = { weekday: "long", day: "numeric", month: "long", year: "numeric" }

function dayKey(d) {
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
}

function addMonths(d, n) {
  const last = new Date(d.getFullYear(), d.getMonth() + n + 1, 0).getDate()
  return new Date(d.getFullYear(), d.getMonth() + n, Math.min(d.getDate(), last))
}

export function CalendarMonthGrid({
  visibleMonth,
  onPrev,
  onNext,
  selectedDay,
  onSelectDay,
  markedDays,
  collapsed = false,
  onToggleCollapsed,
  actions,
  picker = false,
  minDay,
  rangeFrom,
  daysHidden = false,
  roomy = false,
}) {
  const { locale, t } = useLocale()
  const firstDayOfWeek = FIRST_DAY[locale] ?? 1
  const [focusKey, setFocusKey] = useState(null)
  const moved = useRef(false)
  const gridRef = useRef(null)
  useEffect(() => {
    if (!moved.current || !focusKey) return
    moved.current = false
    gridRef.current?.querySelector(`[data-day="${focusKey}"]`)?.focus()
  }, [focusKey, visibleMonth])

  const { weekdayLabels, weekendCols, cells } = useMemo(() => {
    const fmtNarrow = getDateTimeFormat(locale, OPTS_WEEKDAY_NARROW)
    const labels = []
    const weekend = new Set()
    for (let i = 0; i < 7; i++) {
      const weekday = (firstDayOfWeek + i) % 7
      labels.push(fmtNarrow.format(new Date(2024, 0, 7 + weekday)))
      if (weekday === 0 || weekday === 6) weekend.add(i)
    }

    let gridStart
    let count
    if (collapsed) {
      const anchor = startOfDay(visibleMonth)
      const lead = (anchor.getDay() - firstDayOfWeek + 7) % 7
      gridStart = new Date(anchor)
      gridStart.setDate(anchor.getDate() - lead)
      count = 14
    } else {
      const first = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), 1)
      const lead = (first.getDay() - firstDayOfWeek + 7) % 7
      gridStart = new Date(first)
      gridStart.setDate(first.getDate() - lead)
      count = 42
    }

    const out = []
    for (let i = 0; i < count; i++) {
      const d = new Date(gridStart)
      d.setDate(gridStart.getDate() + i)
      out.push(d)
    }
    return { weekdayLabels: labels, weekendCols: weekend, cells: out }
  }, [locale, firstDayOfWeek, visibleMonth, collapsed])

  const today = startOfDay(new Date())
  const todayKey = dayKey(today)
  const selectedKey = selectedDay ? dayKey(selectedDay) : null
  const minTime = minDay ? startOfDay(minDay).getTime() : null
  const fromTime = rangeFrom ? startOfDay(rangeFrom).getTime() : null
  const toTime = selectedDay ? startOfDay(selectedDay).getTime() : null
  const fullDay = getDateTimeFormat(locale, OPTS_DAY_FULL)
  const month = visibleMonth.getMonth()
  const usable = (d) => !collapsed && d.getMonth() === month && !(minTime != null && d < minTime)
  const has = (key) => key && cells.some((d) => dayKey(d) === key && usable(d))
  const stopKey = picker
    ? ([focusKey, selectedKey, todayKey].find(has) ??
      (cells.find(usable) ? dayKey(cells.find(usable)) : null))
    : null

  const onDayKey = (e, d) => {
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl"
    const lead = (d.getDay() - firstDayOfWeek + 7) % 7
    const moves = {
      ArrowLeft: () => addDays(d, rtl ? 1 : -1),
      ArrowRight: () => addDays(d, rtl ? -1 : 1),
      ArrowUp: () => addDays(d, -7),
      ArrowDown: () => addDays(d, 7),
      PageUp: () => addMonths(d, -1),
      PageDown: () => addMonths(d, 1),
      Home: () => addDays(d, -lead),
      End: () => addDays(d, 6 - lead),
    }
    const next = moves[e.key]?.()
    if (!next) return
    e.preventDefault()
    if (minTime != null && next < minTime) return
    const shift = (next.getFullYear() - visibleMonth.getFullYear()) * 12 + next.getMonth() - month
    if (shift < 0) onPrev?.()
    else if (shift > 0) onNext?.()
    moved.current = true
    setFocusKey(dayKey(next))
  }

  return (
    <div className="px-3 pt-3 pb-1">
      { }
      <div
        className={cn(
          "mb-1.5 flex items-center gap-0.5",
          roomy && "sticky top-0 z-10 -mt-3 bg-popover pt-3",
        )}
      >
        <span className="inline-block text-[0.9375rem] font-bold tracking-tight [&::first-letter]:uppercase">
          {getDateTimeFormat(locale, OPTS_MONTH_YEAR).format(visibleMonth)}
        </span>
        <button
          type="button"
          onClick={onPrev}
          aria-label={t(collapsed ? "calendar.prevWeeks" : "calendar.prevMonth")}
          className={cn(
            "ml-1 grid size-6 place-items-center rounded-md text-muted-foreground transition hover:bg-accent/60 hover:text-foreground",
            roomy && "pointer-coarse:size-11",
          )}
        >
          <HugeiconsIcon icon={ArrowLeft01Icon} className="size-3.5" strokeWidth={2} />
        </button>
        <button
          type="button"
          onClick={onNext}
          aria-label={t(collapsed ? "calendar.nextWeeks" : "calendar.nextMonth")}
          className={cn(
            "grid size-6 place-items-center rounded-md text-muted-foreground transition hover:bg-accent/60 hover:text-foreground",
            roomy && "pointer-coarse:size-11",
          )}
        >
          <HugeiconsIcon icon={ArrowRight01Icon} className="size-3.5" strokeWidth={2} />
        </button>
        {
}
        {actions && <div className="ml-auto flex items-center gap-0.5">{actions}</div>}
      </div>

      { }
      {!daysHidden && (
        <>
          <div ref={gridRef} className="grid grid-cols-7 gap-y-0.5">
            {weekdayLabels.map((label, i) => (
              <span
                key={`h-${i}`}
                className={cn(
                  "grid h-6 place-items-center text-[0.6875rem] font-semibold uppercase",
                  picker
                    ? weekendCols.has(i)
                      ? "text-muted-foreground"
                      : "text-foreground/75"
                    : weekendCols.has(i)
                      ? "text-muted-foreground/35"
                      : "text-muted-foreground/70",
                )}
              >
                {label}
              </span>
            ))}
            {cells.map((d) => {
              const key = dayKey(d)
              const dim = !collapsed && d.getMonth() !== visibleMonth.getMonth()
              const isToday = key === todayKey
              const isSelected = key === selectedKey
              const marked = markedDays?.has(key)
              const time = d.getTime()
              const disabled = minTime != null && time < minTime
              const isFrom = fromTime != null && time === fromTime
              const inRange = fromTime != null && toTime != null && time > fromTime && time < toTime
              return (
                <button
                  key={key}
                  type="button"
                  disabled={disabled}
                  aria-pressed={picker ? isSelected : undefined}
                  aria-label={picker ? fullDay.format(d) : undefined}
                  data-day={picker ? key : undefined}
                  tabIndex={picker ? (key === stopKey ? 0 : -1) : undefined}
                  onKeyDown={picker ? (e) => onDayKey(e, d) : undefined}
                  onFocus={picker ? () => setFocusKey(key) : undefined}
                  onClick={() => onSelectDay(startOfDay(d))}
                  className={cn(
                    "relative mx-auto grid size-7 place-items-center rounded-full text-[0.75rem] tabular-nums transition",
                    roomy && "pointer-coarse:size-11 pointer-coarse:text-[0.875rem]",
                    dim
                      ? picker
                        ? "text-muted-foreground"
                        : "text-muted-foreground/35"
                      : "text-foreground",
                    picker
                      ? [
                          "outline-none focus-visible:ring-2 focus-visible:ring-brand/60 focus-visible:ring-offset-1 focus-visible:ring-offset-popover",
                          disabled && "cursor-not-allowed text-muted-foreground/25",
                          !disabled && !isSelected && "hover:bg-accent/60",
                          inRange && "bg-brand/[0.10]",
                          isFrom && !isSelected && "bg-brand/[0.18] font-semibold",
                          isToday && !isSelected && "font-semibold text-brand ring-1 ring-brand/50",
                          isSelected && "bg-brand-solid font-semibold text-white shadow-sm",
                        ]
                      : [
                          !isToday && !isSelected && "hover:bg-accent/60",
                          isSelected && !isToday && "bg-accent font-semibold",
                          isToday && "bg-brand-solid font-semibold text-white shadow-sm",
                        ],
                  )}
                >
                  {d.getDate()}
                  {marked && (
                    <span
                      aria-hidden="true"
                      className={cn(
                        "absolute bottom-0.5 size-1 rounded-full",
                        (picker ? isSelected : isToday) ? "bg-white/80" : "bg-brand",
                      )}
                    />
                  )}
                </button>
              )
            })}
          </div>

          {onToggleCollapsed && (
            <button
              type="button"
              onClick={onToggleCollapsed}
              aria-expanded={!collapsed}
              aria-label={t(collapsed ? "calendar.expandGrid" : "calendar.collapseGrid")}
              className="mt-0.5 flex w-full items-center justify-center rounded-md py-0.5 text-muted-foreground/70 transition hover:bg-accent/50 hover:text-foreground"
            >
              <HugeiconsIcon
                icon={ArrowDown01Icon}
                className={cn(
                  "size-4 transition-transform duration-200",
                  !collapsed && "rotate-180",
                )}
                strokeWidth={2}
              />
            </button>
          )}
        </>
      )}
    </div>
  )
}
