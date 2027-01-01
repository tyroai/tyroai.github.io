import { useMemo } from "react"
import { useCalendarEvents } from "@/hooks/useCalendarEvents"
import { useManager } from "@/hooks/useManager"
import { lastAdvance, openAdvances, tripFromEvents } from "@/features/selfservice/lib/advanceHints"
import { addDays, startOfDay, ymd } from "@/lib/leaveDays"

const AHEAD = 31

export function useAdvanceHints({ advances, today, enabled = true }) {
  const day = ymd(today)
  const open = useMemo(() => openAdvances(enabled ? advances : null), [enabled, advances])
  const last = useMemo(() => lastAdvance(enabled ? advances : null), [enabled, advances])
  const span = useMemo(() => {
    const from = startOfDay(today)
    return { from, to: addDays(from, AHEAD) }
  }, [day])
  const cal = useCalendarEvents(span.from, span.to, enabled)
  const trip = useMemo(
    () => (enabled && cal.status === "ready" ? tripFromEvents(cal.events, span.from) : null),
    [enabled, cal.status, cal.events, span],
  )
  const manager = useManager(enabled)
  return { open, last, trip, manager }
}
