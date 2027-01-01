import { Suspense, lazy } from "react"
import SparklesIcon from "@hugeicons/core-free-icons/SparklesIcon"
import { useSidebar } from "@/components/ui/sidebar"
import { NavSecondary } from "./NavSecondary"
import { CardSkeleton } from "@/components/changelog/card/shared"
import { useWhatsNewCardStyle, useWhatsNewMinimized } from "@/hooks/useWhatsNewCardStyle"
import {
  canMinimizeWhatsNewCard,
  WHATS_NEW_CARD_HEIGHT_PX,
  WHATS_NEW_MINI_HEIGHT_PX,
  writeWhatsNewMinimized,
} from "@/lib/whatsNewCardStyle"

const WhatsNewCard = lazy(() => import("@/components/changelog/card/WhatsNewCard"))

export function SidebarWhatsNew({ activeId, onSelect, unread }) {
  const { state, isMobile } = useSidebar()
  const collapsed = state === "collapsed" && !isMobile
  const styleId = useWhatsNewCardStyle()
  const surface = isMobile ? "mobile" : "desktop"
  const minimized = useWhatsNewMinimized(surface)
  const canMinimize = canMinimizeWhatsNewCard(styleId)

  if (collapsed) {
    return (
      <NavSecondary
        items={[{ id: "whats-new", labelKey: "whatsNew.title", icon: SparklesIcon, ready: true, badge: unread }]}
        activeId={activeId}
        onSelect={onSelect}
      />
    )
  }

  if (minimized) {
    return (
      <div className="px-2 pb-1">
        <Suspense fallback={<CardSkeleton heightPx={WHATS_NEW_MINI_HEIGHT_PX} />}>
          <WhatsNewCard
            active={activeId === "whats-new"}
            styleId={styleId}
            mini
            onRestore={
              !isMobile || canMinimize ? () => writeWhatsNewMinimized(surface, false) : undefined
            }
          />
        </Suspense>
      </div>
    )
  }

  return (
    <div className="px-2 pb-1">
      {
}
      <Suspense fallback={<CardSkeleton heightPx={WHATS_NEW_CARD_HEIGHT_PX[styleId] ?? 208} />}>
        <WhatsNewCard
          active={activeId === "whats-new"}
          styleId={styleId}
          onMinimize={() => writeWhatsNewMinimized(surface, true)}
        />
      </Suspense>
    </div>
  )
}
