import { useEffect, useMemo, useState } from "react"
import { useIsAppAdmin } from "@/hooks/useAuthorizations"
import { usePageAccess } from "@/hooks/usePageAccess"
import { hasPendingAsk } from "@/lib/chatBus"
import { isReturningBrowser, readSeenId, writeSeenId } from "../entryText"
import {
  entriesSince,
  hasEntry,
  latestEntryId,
  loadEntries,
  visibleEntries,
} from "@/data/changelogMeta"

export function useWhatsNewDialog() {
  const adminVerdict = useIsAppAdmin()
  const isAdmin = adminVerdict === true
  const { canOpen } = usePageAccess()
  const [shown, setShown] = useState(null)

  const visible = useMemo(
    () => visibleEntries({ isAdmin, surface: "dialog", canOpen }),
    [isAdmin, canOpen],
  )
  const marker = useMemo(() => visibleEntries({ isAdmin, canOpen }), [isAdmin, canOpen])

  useEffect(() => {
    if (adminVerdict === undefined) return undefined
    const latest = latestEntryId(marker)
    if (!latest) return undefined
    let alive = true
    const open = (mode, items) =>
      loadEntries(items)
        .then((full) => {
          if (!alive || !full.length) return
          setShown({ mode, items: full })
          writeSeenId(latest)
        })
        .catch(() => {})
    const stop = () => {
      alive = false
    }
    const seen = readSeenId()
    if (!seen) {
      if (isReturningBrowser() && visible.some((e) => e.notify)) {
        if (hasPendingAsk()) return undefined
        open("catchup", visible)
        return stop
      }
      writeSeenId(latest)
      return undefined
    }
    if (seen === latest) return undefined
    const fresh = entriesSince(seen, visible)
    if (!fresh.length) {
      if (!hasEntry(seen)) writeSeenId(latest)
      return undefined
    }
    if (!fresh.some((e) => e.notify)) return undefined
    if (hasPendingAsk()) return undefined
    open("new", fresh)
    return stop
  }, [visible, marker, adminVerdict])

  return [shown, setShown]
}
