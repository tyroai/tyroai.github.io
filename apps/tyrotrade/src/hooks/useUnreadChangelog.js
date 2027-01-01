import { useEffect, useState } from "react"
import { useAccess } from "@/hooks/useAccess"
import { canOpenRoute } from "@/access"
import { readSeenId, subscribeSeenId } from "@/lib/changelogSeen"
import { entriesSince, latestEntryId, visibleEntries } from "@/data/changelog"
import { loadNews } from "@/lib/newsStore"

export function useUnreadChangelog() {
  const access = useAccess()
  const [unread, setUnread] = useState(0)
  useEffect(() => {
    let cancelled = false
    let all = null
    const compute = () => {
      if (cancelled) return
      const seen = readSeenId()
      if (!seen || !all) {
        setUnread(0)
        return
      }
      const visible = visibleEntries(all, {
        isAdmin: access.isAdmin,
        canOpen: (r) => canOpenRoute(access, r),
      })
      setUnread(seen === latestEntryId(visible) ? 0 : entriesSince(seen, visible).length)
    }
    const load = () => {
      if (all) return compute()
      loadNews()
        .then((entries) => {
          all = entries
          compute()
        })
        .catch(() => {
        })
    }
    if (readSeenId()) load()
    const unsubscribe = subscribeSeenId(load)
    return () => {
      cancelled = true
      unsubscribe()
    }
  }, [access])
  return unread
}
