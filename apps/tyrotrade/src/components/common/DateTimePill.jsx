import { useEffect, useState } from "react"
import CalendarAdd01Icon from "@hugeicons/core-free-icons/CalendarAdd01Icon"
import { CalendarAdd01Icon as AnimatedCalendarIcon } from "@/components/ui/calendar-add-01"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useAnimatedIcon } from "@/hooks/useAnimatedIcon"
import { useLocale } from "@/hooks/useLocale"
import { getDateTimeFormat } from "@/lib/intl-cache"

const OPTS_WEEKDAY_SHORT = { weekday: "short" }
const OPTS_DATE_SHORT = { day: "numeric", month: "short" }
const OPTS_WEEKDAY_LONG = { weekday: "long" }
const OPTS_FULL_DATE = { day: "numeric", month: "long", year: "numeric" }
const OPTS_TIME = { hour: "2-digit", minute: "2-digit" }

function format(now, locale) {
  return {
    weekdayShort: getDateTimeFormat(locale, OPTS_WEEKDAY_SHORT).format(now),
    dateShort: getDateTimeFormat(locale, OPTS_DATE_SHORT).format(now),
    weekdayLong: getDateTimeFormat(locale, OPTS_WEEKDAY_LONG).format(now),
    fullDate: getDateTimeFormat(locale, OPTS_FULL_DATE).format(now),
    time: getDateTimeFormat(locale, OPTS_TIME).format(now),
  }
}

export function DateTimePill({ className = "", badge = 0, ref, ...props }) {
  const { locale } = useLocale()
  const [now, setNow] = useState(() => new Date())
  const { icon: calendarIcon, hoverProps } = useAnimatedIcon({
    icon: CalendarAdd01Icon,
    animatedIcon: AnimatedCalendarIcon,
  })

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60 * 1000)
    return () => clearInterval(t)
  }, [])

  const { weekdayShort, dateShort, weekdayLong, fullDate, time } = format(now, locale)

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          ref={ref}
          {...props}
          {...hoverProps}
          aria-label={`${weekdayLong}, ${fullDate} · ${time}`}
          className={
            "relative flex h-9 items-center gap-1.5 rounded-xl px-2 transition hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 [&_svg]:!size-5 md:pl-1.5 md:pr-2 " +
            className
          }
        >
          <span className="relative grid place-items-center">
            {calendarIcon}
            {badge > 0 && (
              <span className="absolute -top-1.5 -right-2 grid h-[0.9375rem] min-w-[0.9375rem] place-items-center rounded-full bg-badge px-1 text-[0.5625rem] font-bold leading-none text-badge-foreground ring-2 ring-background">
                {badge > 9 ? "9+" : badge}
              </span>
            )}
          </span>
          <div className="hidden flex-col leading-tight md:flex">
            <span className="text-[0.625rem] font-semibold uppercase tracking-wider text-foreground/80">
              {weekdayShort}
            </span>
            <span className="text-[0.625rem] text-muted-foreground">{dateShort}</span>
          </div>
        </button>
      </TooltipTrigger>
      <TooltipContent side="bottom" sideOffset={6} className="flex-col items-center gap-0 px-3 py-2 text-center">
        {
}
        <div className="text-[0.6875rem] font-semibold uppercase tracking-wider text-background">
          {weekdayLong}
        </div>
        <div className="mt-0.5 text-xs text-background/90">{fullDate}</div>
        <div className="mt-0.5 text-[0.6875rem] tabular-nums text-background/65">{time}</div>
      </TooltipContent>
    </Tooltip>
  )
}
