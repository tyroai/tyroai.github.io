import { useEffect, useState } from "react"
import { useIsAppAdmin } from "@/hooks/useAuthorizations"
import { usePageAccess } from "@/hooks/usePageAccess"
import { readSeenId, subscribeSeenId } from "@/lib/changelogSeen"

export function useWhatsNewFeed(limit = 3) {
  const isAdmin = useIsAppAdmin() === true
  const { canOpen } = usePageAccess()
  const [state, setState] = useState({ loaded: false, entries: [], unread: 0, unreadIds: [] })

  useEffect(() => {
    let cancelled = false
    let mod = null

    const compute = () => {
      if (!mod || cancelled) return
      const visible = mod.visibleEntries({ isAdmin, surface: "card", canOpen })
      const counted = mod.visibleEntries({ isAdmin, canOpen })
      const seen = readSeenId()
      const fresh = seen ? mod.entriesSince(seen, counted) : []
      setState({
        loaded: true,
        entries: visible.slice(0, limit),
        unread: fresh.length,
        unreadIds: fresh.map((e) => e.id),
      })
    }

    import("@/data/changelog")
      .then((m) => {
        mod = m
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
  }, [isAdmin, canOpen, limit])

  return state
}
