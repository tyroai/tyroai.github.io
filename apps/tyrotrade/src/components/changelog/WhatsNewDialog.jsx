import { useEffect, useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"
import { useAccess } from "@/hooks/useAccess"
import { canOpenRoute } from "@/access"
import { hasPendingAsk } from "@/lib/chatBus"
import { claimStartupModal, releaseStartupModal } from "@/lib/startupModal"
import {
  entriesSince,
  isReturningBrowser,
  KIND_ORDER,
  latestEntryId,
  readSeenId,
  visibleEntries,
  writeSeenId,
} from "./entryText"
import { WhatsNewSheet } from "./WhatsNewSheet"
import { useNews } from "@/lib/newsStore"

const MAX_IN_DIALOG = 5

export function WhatsNewDialog() {
  const navigate = useNavigate()
  const access = useAccess()
  const [shown, setShown] = useState(null)

  const news = useNews()
  const visible = useMemo(
    () => visibleEntries(news.entries, { isAdmin: access.isAdmin, canOpen: (r) => canOpenRoute(access, r), surface: "dialog" }),
    [access, news.entries],
  )

  useEffect(() => {
    const latest = latestEntryId(visible)
    if (!latest) return
    const seen = readSeenId()
    if (!seen) {
      if (isReturningBrowser() && visible.some((e) => e.notify)) {
        if (hasPendingAsk()) return
        if (!claimStartupModal("whats-new")) return
        setShown({ mode: "catchup", items: visible })
      }
      writeSeenId(latest)
      return
    }
    if (seen === latest) return
    const fresh = entriesSince(seen, visible)
    if (!fresh.length) {
      if (!visible.some((e) => e.id === seen)) writeSeenId(latest)
      return
    }
    if (!fresh.some((e) => e.notify)) return
    if (hasPendingAsk()) return
    if (!claimStartupModal("whats-new")) return
    setShown({ mode: "new", items: fresh })
    writeSeenId(latest)
  }, [visible])

  if (!shown?.items?.length) return null
  const items = [...shown.items].sort(
    (a, b) => (KIND_ORDER[a.kind] ?? 99) - (KIND_ORDER[b.kind] ?? 99),
  )
  const close = () => {
    setShown(null)
    releaseStartupModal()
  }
  const go = (to) => {
    close()
    navigate(to)
  }
  return <WhatsNewSheet mode={shown.mode} items={items} max={MAX_IN_DIALOG} onClose={close} onGo={go} />
}
