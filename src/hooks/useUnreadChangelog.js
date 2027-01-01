import { useEffect, useState } from "react"
import { useIsAppAdmin } from "@/hooks/useAuthorizations"
import { usePageAccess } from "@/hooks/usePageAccess"
import { readSeenId, subscribeSeenId } from "@/lib/changelogSeen"

export function useUnreadChangelog() {
  const isAdmin = useIsAppAdmin() === true
  const { canOpen } = usePageAccess()
  const [unread, setUnread] = useState(0)
  const [seenNonce, setSeenNonce] = useState(0)
  useEffect(() => subscribeSeenId(() => setSeenNonce((n) => n + 1)), [])
  useEffect(() => {
    let cancelled = false
    const seen = readSeenId()
    if (!seen) return undefined
    import("@/data/changelogMeta")
      .then(({ entriesSince, latestEntryId, visibleEntries }) => {
        if (cancelled) return
        const visible = visibleEntries({ isAdmin, canOpen })
        setUnread(seen === latestEntryId(visible) ? 0 : entriesSince(seen, visible).length)
      })
      .catch(() => {
      })
    return () => {
      cancelled = true
    }
  }, [isAdmin, canOpen, seenNonce])
  return unread
}
