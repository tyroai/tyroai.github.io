import { useCallback, useEffect, useMemo, useRef } from "react"
import { useLocale } from "@/hooks/useLocale"
import { useSelfServiceTeam } from "@/hooks/useSelfServiceTeam"
import { fromOccasion, fromTeamLeaves } from "./lib/items"
import { dayKey } from "./lib/range"
import { teamLeaves } from "./lib/teamLeaves"
import { useCalendarOccasions } from "./useCalendarOccasions"

const EMPTY = []

export function usePeopleDays({ first, last, today, team: withTeam = false }) {
  const { t } = useLocale()
  const todayKey = dayKey(today)
  const occasions = useCalendarOccasions({
    firstMs: first.getTime(),
    lastMs: last.getTime(),
    today,
  })
  const team = useSelfServiceTeam(withTeam)
  const members = useMemo(() => (withTeam ? teamLeaves(team) : EMPTY), [withTeam, team])
  const days = useMemo(() => {
    const ctx = { t, todayKey }
    return [
      ...members.flatMap((m) => fromTeamLeaves(m.person, m.leaves, ctx)),
      ...occasions.entries.map((o) => fromOccasion(o, ctx)),
    ]
  }, [members, occasions.entries, t, todayKey])
  const teamRef = useRef(team)
  useEffect(() => {
    teamRef.current = team
  })
  const refresh = useCallback(() => {
    if (withTeam) teamRef.current.refresh?.()
  }, [withTeam])
  return useMemo(() => ({ days, refresh }), [days, refresh])
}
