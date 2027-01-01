import { useCallback, useRef, useState } from "react"
import { useMsal } from "@azure/msal-react"
import { calendarChanged } from "@/hooks/useCalendarEvents"
import { useLocale } from "@/hooks/useLocale"
import { respondToInvite } from "@/lib/calendarInvites"
import { STATUS } from "@/lib/graph"
import { showResultToast } from "@/lib/refreshToast"

export function useRsvp() {
  const { t } = useLocale()
  const { instance, accounts } = useMsal()
  const account = accounts[0] ?? null
  const [busy, setBusy] = useState({})
  const inFlight = useRef(new Set())

  const answer = useCallback(
    async (event, action) => {
      if (inFlight.current.has(event.id)) return false
      inFlight.current.add(event.id)
      setBusy((b) => ({ ...b, [event.id]: action }))
      const res = await respondToInvite(instance, account, event.id, action)
      inFlight.current.delete(event.id)
      setBusy((b) => {
        const next = { ...b }
        delete next[event.id]
        return next
      })
      if (res.status !== STATUS.ready) {
        showResultToast({
          state: "error",
          title: t("myspace.invite.failed"),
          detail: t("myspace.invite.failedBody"),
        })
        return false
      }
      showResultToast({
        title: t(`myspace.invite.sent.${action}`),
        detail: event.subject || t("calendar.noSubject"),
      })
      calendarChanged()
      return true
    },
    [instance, account, t],
  )

  return { busy, answer }
}
