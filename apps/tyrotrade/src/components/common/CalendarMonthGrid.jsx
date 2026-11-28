import { useMemo } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import ArrowDown01Icon from "@hugeicons/core-free-icons/ArrowDown01Icon"
import ArrowLeft01Icon from "@hugeicons/core-free-icons/ArrowLeft01Icon"
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon"
import { useLocale } from "@/hooks/useLocale"
import { getDateTimeFormat } from "@/lib/intl-cache"
import { cn } from "@/lib/utils"

// Hoisted so the per-locale Intl cache key stays stable — a fresh object
// literal each render would allocate a new formatter and never hit the cache
// (the cache keys on locale + JSON.stringify(options)).
const OPTS_MONTH_YEAR = { month: "long", year: "numeric" }
const OPTS_WEEKDAY_NARROW = { weekday: "narrow" }

// First day of the week per locale. Intl.Locale#getWeekInfo would answer this
// properly but its browser support isn't universal, so this stays explicit.
const FIRST_DAY = { en: 0, tr: 1, ru: 1, ar: 6 }

function startOfDay(d) {
  const x = new Date(d)
  x.setHours(0, 0, 0, 0)
  return x
}

function dayKey(d) {
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
}

/**
 * The mini calendar at the top of the panel — Outlook's macOS dropdown shape.
 *
 * Collapsed by default to TWO week rows (the week that contains `visibleMonth`
 * plus the next), because the panel's real content is the agenda underneath:
 * six week rows push today's meetings below the fold, and the person opening
 * this is almost always asking "what's next", not browsing October. The
 * chevron underneath expands to the full six-week month, exactly like the
 * disclosure control in Outlook.
 *
 * `visibleMonth` therefore does double duty as the ANCHOR date: collapsed, the
 * grid starts at that date's week and prev/next should step ±14 days;
 * expanded, its month is shown and prev/next step ±1 month. The parent owns
 * that stepping — the grid only reports clicks.
 */
export function CalendarMonthGrid({
  visibleMonth,
  onPrev,
  onNext,
  selectedDay,
  onSelectDay,
  markedDays,
  collapsed = false,
  onToggleCollapsed,
  // Arama sırasında yalnız başlık satırı: sonuçlar günü değil ayı izler.
  daysHidden = false,
  actions,
}) {
  const { locale, t } = useLocale()
  const firstDayOfWeek = FIRST_DAY[locale] ?? 1

  const { weekdayLabels, weekendCols, cells } = useMemo(() => {
    // Weekday headers: walk a known week and rotate to the locale's start day.
    const fmtNarrow = getDateTimeFormat(locale, OPTS_WEEKDAY_NARROW)
    const labels = []
    const weekend = new Set()
    for (let i = 0; i < 7; i++) {
      // 2024-01-07 is a Sunday, so +index lands on each weekday in turn.
      const weekday = (firstDayOfWeek + i) % 7
      labels.push(fmtNarrow.format(new Date(2024, 0, 7 + weekday)))
      // Outlook greys the weekend columns; that is what makes the strip read
      // as a week at a glance rather than seven equal letters.
      if (weekday === 0 || weekday === 6) weekend.add(i)
    }

    let gridStart
    let count
    if (collapsed) {
      // Two rows anchored to the week containing the anchor date.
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

  return (
    <div className="px-3 pt-3 pb-1">
      <div className="mb-1.5 flex items-center gap-0.5">
        <span className="inline-block text-[0.9375rem] font-bold tracking-tight [&::first-letter]:uppercase">
          {getDateTimeFormat(locale, OPTS_MONTH_YEAR).format(visibleMonth)}
        </span>
        <button
          type="button"
          onClick={onPrev}
          aria-label={t(collapsed ? "calendar.prevWeeks" : "calendar.prevMonth")}
          className="ml-1 grid size-6 place-items-center rounded-md text-muted-foreground transition hover:bg-accent/60 hover:text-foreground"
        >
          <HugeiconsIcon icon={ArrowLeft01Icon} className="size-3.5" strokeWidth={2} />
        </button>
        <button
          type="button"
          onClick={onNext}
          aria-label={t(collapsed ? "calendar.nextWeeks" : "calendar.nextMonth")}
          className="grid size-6 place-items-center rounded-md text-muted-foreground transition hover:bg-accent/60 hover:text-foreground"
        >
          <HugeiconsIcon icon={ArrowRight01Icon} className="size-3.5" strokeWidth={2} />
        </button>
        {/* The panel-level actions (+ / …) live at the row's far end — they
            belong to the panel, the grid just reserves them the slot so the
            header reads as one line, the way Outlook draws it. */}
        {actions && <div className="ml-auto flex items-center gap-0.5">{actions}</div>}
      </div>

      {!daysHidden && (
        <>
      <div className="grid grid-cols-7 gap-y-0.5">
        {weekdayLabels.map((label, i) => (
          <span
            key={`h-${i}`}
            className={cn(
              "grid h-6 place-items-center text-[0.625rem] font-semibold uppercase",
              weekendCols.has(i) ? "text-muted-foreground/35" : "text-muted-foreground/70",
            )}
          >
            {label}
          </span>
        ))}
        {cells.map((d) => {
          const key = dayKey(d)
          // Collapsed rows span month boundaries, so "in month" would grey
          // half the strip for no reason a reader can see — every visible day
          // is equally real there.
          const dim = !collapsed && d.getMonth() !== visibleMonth.getMonth()
          const isToday = key === todayKey
          const isSelected = key === selectedKey
          const marked = markedDays?.has(key)
          return (
            <button
              key={key}
              type="button"
              onClick={() => onSelectDay(startOfDay(d))}
              className={cn(
                "relative mx-auto grid size-7 place-items-center rounded-full text-[0.71875rem] tabular-nums transition",
                dim ? "text-muted-foreground/35" : "text-foreground",
                !isToday && !isSelected && "hover:bg-accent/60",
                isSelected && !isToday && "bg-accent font-semibold",
                // A filled circle, not a rounded square — the one shape every
                // calendar user already reads as "today".
                isToday && "bg-brand font-semibold text-white shadow-sm",
              )}
            >
              {d.getDate()}
              {marked && (
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute bottom-0.5 size-1 rounded-full",
                    isToday ? "bg-white/80" : "bg-brand",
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
            className={cn("size-4 transition-transform duration-200", !collapsed && "rotate-180")}
            strokeWidth={2}
          />
        </button>
      )}
        </>
      )}
    </div>
  )
}
