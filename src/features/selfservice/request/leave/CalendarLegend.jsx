import { useLocale } from "@/hooks/useLocale"
import { TeamBadge } from "./CalendarDay"

const MARKS = {
  holiday: <span aria-hidden="true" className="size-1.5 rounded-full bg-brand-ink" />,
  eve: (
    <span
      aria-hidden="true"
      className="size-2 rounded-full bg-[linear-gradient(90deg,var(--brand-ink)_50%,transparent_50%)] ring-1 ring-brand-ink/40"
    />
  ),
  mine: <span aria-hidden="true" className="w-4 border-b-2 border-foreground/60" />,
  pending: (
    <span aria-hidden="true" className="w-4 border-b-2 border-dashed border-foreground/45" />
  ),
  team: <TeamBadge className="relative">2</TeamBadge>,
}

/**
 * Takvimin lejantı — yalnız görünen aylarda bulunan işaretler (`lib/calendarLegend`); hiçbiri
 * yoksa satır hiç yer tutmaz.
 */
export function CalendarLegend({ kinds }) {
  const { t } = useLocale()
  if (!kinds.length) return null
  return (
    <p className="mt-1.5 flex flex-wrap gap-x-3.5 gap-y-1 text-[0.75rem] text-muted-foreground">
      {kinds.map((kind) => (
        <span
          key={kind}
          data-tour={kind === "team" ? "req-team" : undefined}
          className="inline-flex items-center gap-1.5"
        >
          {MARKS[kind]}
          {t(`selfService.leave.legend.${kind}`)}
        </span>
      ))}
    </p>
  )
}
