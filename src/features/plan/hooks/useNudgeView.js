import { useCallback } from "react"
import { useNavigate } from "react-router-dom"
import { requestControl } from "@/components/layout/control/controlIntent"
import { useLocale } from "@/hooks/useLocale"
import { clock, dayLong, dayShort } from "../lib/planText"

/** Hatırlatmanın tonu (satırın noktası): Takvim'in renkleri, çakışma kehribar. */
export const NUDGE_TONE = {
  invite: "meeting",
  conflict: "warn",
  leaveMeetings: "leave",
  leaveForm: "leave",
  autoReply: "leave",
  summary: "focus",
}

/**
 * Hatırlatmanın metni ve eylemi: `(n) → { title, body, label, run, done? }`. Satırın biçimi
 * çağıranda (`PlanAgenda`); burada yalnız ne söylendiği ve ne yapıldığı.
 */
export function useNudgeView({ act, go, onOpen }) {
  const { t, locale } = useLocale()
  const navigate = useNavigate()
  return useCallback(
    (n) => {
      const key = `plan.nudge.${n.kind}`
      const when = (e) =>
        `${dayShort(e.start, locale)} ${clock(e.start, locale)}–${clock(e.end, locale)}`
      const open = (event) => onOpen({ kind: "meeting", id: event.id, title: event.subject, event })
      const base = { title: t(`${key}.title`), label: t(`${key}.act`) }
      if (n.kind === "invite")
        return {
          ...base,
          body: t(`${key}.body`, { title: n.event.subject || "—", when: when(n.event) }),
          run: () => open(n.event),
        }
      if (n.kind === "conflict")
        return {
          ...base,
          body: t(`${key}.body`, {
            a: n.event.subject || "—",
            b: n.other.subject || "—",
            when: when(n.event),
          }),
          run: () => open(n.event),
        }
      if (n.kind === "leaveMeetings")
        return {
          ...base,
          body: t(`${key}.body`, { day: dayLong(n.day, locale), n: n.count }),
          run: () => go.day(n.id.split(":")[1]),
        }
      if (n.kind === "leaveForm")
        return {
          ...base,
          body: t(`${key}.body`, {
            range:
              n.start.getTime() === n.end.getTime()
                ? dayShort(n.start, locale)
                : `${dayShort(n.start, locale)} – ${dayShort(n.end, locale)}`,
          }),
          run: () => navigate(`/self-service?tab=leave&ref=${encodeURIComponent(n.leave.id)}`),
          done: t(`${key}.done`),
        }
      if (n.kind === "autoReply")
        return {
          ...base,
          body: t(`${key}.body`, { day: dayLong(n.day, locale) }),
          run: () => requestControl("open"),
        }
      return {
        ...base,
        body: t(`${key}.body`, { title: n.event.subject || "—" }),
        run: () => act.ask(t(`${key}.ask`, { title: n.event.subject || "—", when: when(n.event) })),
      }
    },
    [t, locale, navigate, act, go, onOpen],
  )
}
