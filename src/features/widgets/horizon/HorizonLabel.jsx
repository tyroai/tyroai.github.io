import { useMinuteNow } from "@/features/myspace/useMinuteNow"
import { useLocale } from "@/hooks/useLocale"
import { countdown, headlineMilestone, paceOf } from "@/lib/horizon"
import { localDayKey } from "@/lib/todo"
import { cn } from "@/lib/utils"
import { countdownPhrase, countdownShort } from "./horizonFormat"
import { useHorizon } from "./useHorizon"

export function HorizonLabel({ className }) {
  const ind = useHorizonIndicator()
  if (!ind) return null
  return (
    <span
      className={cn(
        "text-[0.8125rem] leading-none font-semibold tabular-nums",
        ind.late && "text-danger-ink",
        ind.risk && "text-warning-ink",
        className,
      )}
    >
      <span aria-hidden="true">{ind.text}</span>
      <span className="sr-only">{ind.sr}</span>
    </span>
  )
}

function useHorizonIndicator() {
  const { t, locale } = useLocale()
  const now = useMinuteNow()
  const { status, items } = useHorizon()
  if (status !== "ready") return null
  const today = localDayKey(new Date(now))
  const head = headlineMilestone(items, today)
  if (!head) return null
  const cd = countdown(today, head.dueKey)
  const risk = paceOf(head, today)?.kind === "risk"
  return {
    text: countdownShort(cd, t),
    sr: [countdownPhrase(cd, t, locale), risk && t("widgets.horizon.pace.risk")]
      .filter(Boolean)
      .join(", "),
    late: Boolean(cd.late),
    risk,
    alert: Boolean(cd.late) || risk,
  }
}

export function HorizonIndicator({ children }) {
  return children(useHorizonIndicator())
}
