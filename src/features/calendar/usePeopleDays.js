import { useMemo } from "react"
import { useLocale } from "@/hooks/useLocale"
import { useSelfServiceTeam } from "@/hooks/useSelfServiceTeam"
import { fromOccasion, fromTeamLeaves } from "./lib/items"
import { dayKey } from "./lib/range"
import { teamLeaves } from "./lib/teamLeaves"
import { useCalendarOccasions } from "./useCalendarOccasions"

const EMPTY = []

/**
 * Takvim'in kişi günleri, başka sayfalar için (Planlama): ekibin izinleri (`team`: Self Servis kapısı
 * açıksa) ve kutlamalar (doğum günü, iş yıl dönümü). Takvim'in kayıt biçimiyle döner
 * (`kind`: "teamLeave" · "celebration", `title`, `tail`, `firstKey`, `lastKey`, `icon`).
 */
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
  return useMemo(() => {
    const ctx = { t, todayKey }
    return [
      ...members.flatMap((m) => fromTeamLeaves(m.person, m.leaves, ctx)),
      ...occasions.entries.map((o) => fromOccasion(o, ctx)),
    ]
  }, [members, occasions.entries, t, todayKey])
}
