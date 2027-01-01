import CalendarAdd01Icon from "@hugeicons/core-free-icons/CalendarAdd01Icon"
import { CalendarAdd01Icon as AnimatedCalendarIcon } from "@/components/ui/calendar-add-01"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useAnimatedIcon } from "@/hooks/useAnimatedIcon"
import { useLocale } from "@/hooks/useLocale"
import { ClockText } from "@/components/common/ClockText"
import { useMinuteNow } from "@/hooks/useMinuteNow"
import { formatClock } from "@/lib/clockFormat"

export function DateTimePill({
  className = "",
  badge = 0,
  badgeLabel,
  icon,
  animatedIcon,
  ref,
  ...props
}) {
  const { locale } = useLocale()
  const now = useMinuteNow()
  const { icon: calendarIcon, hoverProps } = useAnimatedIcon({
    icon: icon ?? CalendarAdd01Icon,
    animatedIcon: icon ? animatedIcon : AnimatedCalendarIcon,
  })

  const { weekdayLong, fullDate, time } = formatClock(now, locale)

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          ref={ref}
          {...props}
          {...hoverProps}
          aria-label={
            badge > 0 && badgeLabel
              ? `${weekdayLong}, ${fullDate} · ${time} · ${badgeLabel}`
              : `${weekdayLong}, ${fullDate} · ${time}`
          }
          className={
            "relative flex h-9 shrink-0 items-center gap-1.5 rounded-xl px-2 transition hover:bg-accent md:gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 [&_svg]:!size-5 md:pl-1.5 md:pr-2 pointer-coarse:after:absolute pointer-coarse:after:-inset-1 " +
            className
          }
        >
          {
}
          <span className={"relative grid place-items-center" + (badge > 0 ? " md:mr-1.5" : "")}>
            {calendarIcon}
            {badge > 0 && (
              <span className="absolute -top-1.5 -right-2 grid h-[0.9375rem] min-w-[0.9375rem] place-items-center rounded-full bg-badge px-1 text-[0.5625rem] font-bold leading-none text-badge-foreground ring-2 ring-background">
                {badge > 9 ? "9+" : badge}
              </span>
            )}
          </span>
          <ClockText now={now} locale={locale} />
        </button>
      </TooltipTrigger>
      <TooltipContent
        side="bottom"
        sideOffset={6}
        className="flex-col items-center gap-0 px-3 py-2 text-center"
      >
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
