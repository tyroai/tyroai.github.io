import { HugeiconsIcon } from "@hugeicons/react"
import { useLocale } from "@/hooks/useLocale"
import { cn } from "@/lib/utils"
import { TIMELINE_KINDS, toggleKind } from "../lib/timelineKinds"
import { OCCASION_ICON } from "./occasionIcons"
import { kindLabel } from "./teamText"

const SWATCH = {
  absence: "h-2.5 w-4 rounded-sm bg-brand/25 ring-1 ring-inset ring-brand/55",
  pending: "h-2.5 w-4 rounded-sm border border-dashed border-amber-500 bg-amber-400/25",
  working: "h-2.5 w-4 rounded-sm border border-dashed border-brand/50",
  partial: "size-2.5 rounded-full bg-brand",
}
const BASIC = ["absence", "pending"]

export const FILTER_CHIP =
  "inline-flex h-control-sm items-center gap-1.5 rounded-full px-2.5 text-footnote font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand/40"

export function KindMark({ kind }) {
  if (SWATCH[kind]) return <span aria-hidden="true" className={cn("shrink-0", SWATCH[kind])} />
  return (
    <HugeiconsIcon
      icon={OCCASION_ICON[kind]}
      aria-hidden="true"
      className="size-4 shrink-0 text-brand-ink"
      strokeWidth={2}
    />
  )
}

export function TimelineLegend({ id, full, kinds, picked, onPick, className }) {
  const { t } = useLocale()
  const always = full ? Object.keys(SWATCH) : BASIC
  const items = TIMELINE_KINDS.filter(
    (kind) => always.includes(kind) || kinds?.has(kind) || picked.includes(kind),
  )
  return (
    <div
      role="group"
      aria-label={t("selfService.team.timeline.legend.filter")}
      className={cn("flex flex-wrap items-center gap-1", className)}
    >
      <ul id={id} className="flex flex-wrap items-center gap-1">
        {items.map((kind) => {
          const on = picked.includes(kind)
          return (
            <li key={kind} className="inline-flex">
              <button
                type="button"
                aria-pressed={on}
                onClick={() => onPick(toggleKind(picked, kind))}
                className={cn(
                  FILTER_CHIP,
                  on
                    ? "bg-muted text-foreground"
                    : "text-muted-foreground hover:bg-accent/50 hover:text-foreground",
                )}
              >
                <KindMark kind={kind} />
                {kindLabel(kind, t)}
              </button>
            </li>
          )
        })}
      </ul>
      {picked.length > 0 && (
        <button
          type="button"
          onClick={() => onPick([])}
          className={cn(FILTER_CHIP, "text-brand-ink hover:bg-accent/50")}
        >
          {t("selfService.team.timeline.legend.all")}
        </button>
      )}
    </div>
  )
}
