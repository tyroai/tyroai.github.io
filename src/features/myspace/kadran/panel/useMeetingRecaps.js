import { useEffect, useState } from "react"
import { useMsal } from "@azure/msal-react"
import { loadMeetingInsight } from "@/hooks/useMeetingInsight"
import { INSIGHT } from "@/lib/meetingInsights"
import { recapCandidates } from "../lib/recapCandidates"
import { isAsleep, onWake } from "@/lib/sleepMode"

export function useMeetingRecaps(model, eventOf, real) {
  const { instance, accounts } = useMsal()
  const account = accounts[0] ?? null
  const list = recapCandidates(model, eventOf, real)
  const key = list.map((c) => c.item.id).join("|")
  const tick = Math.floor(real / 30)
  const [found, setFound] = useState({ key: "", ids: [] })
  const [shown, setShown] = useState(0)
  useEffect(() => {
    const onVisible = () => document.visibilityState === "visible" && setShown((n) => n + 1)
    return onWake(onVisible)
  }, [])
  useEffect(() => {
    if (!key || !account || isAsleep()) return undefined
    let live = true
    Promise.all(
      list.map((c) =>
        loadMeetingInsight(instance, account, c.event).then((r) =>
          r.status === INSIGHT.ready ? c.item.id : null,
        ),
      ),
    ).then((ids) => live && setFound({ key, ids: ids.filter(Boolean) }))
    return () => {
      live = false
    }
  }, [key, instance, account, tick, shown])
  if (import.meta.env.DEV && new URLSearchParams(window.location.search).has("kadranDemo"))
    return list.slice(0, 1).map((c) => c.item)
  if (found.key !== key) return []
  return list.filter((c) => found.ids.includes(c.item.id)).map((c) => c.item)
}
