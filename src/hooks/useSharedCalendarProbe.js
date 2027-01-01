import { useEffect, useState } from "react"
import { useMsal } from "@azure/msal-react"
import { isMsalConfigured } from "@/lib/msal"
import { graphGet, STATUS } from "@/lib/graph"
import { createSessionCache } from "@/lib/sessionCache"


const CONCURRENCY = 4
const verdicts = createSessionCache({ name: "sharedCalendarProbe" })

export function clearSharedCalendarProbe() {
  verdicts.clear()
}

async function probe(instance, account, address) {
  const key = address.toLowerCase()
  if (verdicts.has(key)) return verdicts.get(key)
  const now = new Date()
  const params = new URLSearchParams({
    startDateTime: now.toISOString(),
    endDateTime: new Date(now.getTime() + 60 * 60 * 1000).toISOString(),
    $select: "id",
    $top: "1",
  })
  const res = await graphGet(instance, account, {
    path: `/users/${encodeURIComponent(address)}/calendarView?${params.toString()}`,
    scopes: ["Calendars.Read.Shared"],
  })
  const ok = res.status === STATUS.ready
  if (ok || res.status === STATUS.denied) verdicts.set(key, ok)
  return ok
}

export function useSharedCalendarProbe(candidates, enabled) {
  const { instance, accounts } = useMsal()
  const account = accounts[0] ?? null
  const [open, setOpen] = useState(() =>
    candidates.filter((c) => verdicts.get(c.address?.toLowerCase())),
  )
  const [checking, setChecking] = useState(false)

  const key = candidates.map((c) => c.address).join(",")

  useEffect(() => {
    if (!enabled || !isMsalConfigured || !account || candidates.length === 0) return
    let alive = true
    const found = []
    const queue = [...candidates]
    ;(async () => {
      setChecking(true)
      async function worker() {
        while (queue.length && alive) {
          const person = queue.shift()
          if (!person?.address) continue
          const ok = await probe(instance, account, person.address)
          if (!alive) return
          if (ok) {
            found.push(person)
            setOpen([...found])
          }
        }
      }
      await Promise.all(Array.from({ length: CONCURRENCY }, worker))
      if (alive) setChecking(false)
    })()
    return () => {
      alive = false
    }
  }, [enabled, key, account, instance, candidates])

  return { open, checking }
}
