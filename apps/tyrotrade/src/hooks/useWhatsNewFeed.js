import { useEffect, useState } from "react"
import { useAccess } from "@/hooks/useAccess"
import { canOpenRoute } from "@/access"
import { readSeenId, subscribeSeenId } from "@/lib/changelogSeen"
import { entriesSince, visibleEntries } from "@/data/changelog"
import { loadNews } from "@/lib/newsStore"

export function useWhatsNewFeed(limit = 3) {
  const access = useAccess()
  const [state, setState] = useState({ loaded: false, entries: [], unread: 0, unreadIds: [] })

  useEffect(() => {
    let cancelled = false
    let all = null

    const compute = () => {
      if (!all || cancelled) return
      const visible = visibleEntries(all, {
        isAdmin: access.isAdmin,
        canOpen: (r) => canOpenRoute(access, r),
        surface: "card",
      })
      const seen = readSeenId()
      const fresh = seen ? entriesSince(seen, visible) : []
      setState({
        loaded: true,
        entries: visible.slice(0, limit),
        unread: fresh.length,
        unreadIds: fresh.map((e) => e.id),
      })
    }

    loadNews()
      .then((entries) => {
        all = entries
        compute()
      })
      .catch(() => {
        if (!cancelled) setState((s) => ({ ...s, loaded: true }))
      })

    const unsubscribe = subscribeSeenId(compute)
    return () => {
      cancelled = true
      unsubscribe()
    }
  }, [access, limit])

  return state
}
