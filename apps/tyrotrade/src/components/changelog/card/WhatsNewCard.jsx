import { useNavigate } from "react-router-dom"
import SparklesIcon from "@hugeicons/core-free-icons/SparklesIcon"
import { useLocale } from "@/hooks/useLocale"
import { useWhatsNewCardStyle } from "@/hooks/useWhatsNewCardStyle"
import { useWhatsNewFeed } from "@/hooks/useWhatsNewFeed"
import {
  DEFAULT_WHATS_NEW_CARD_STYLE,
  WHATS_NEW_CARD_HEIGHT_PX,
  WHATS_NEW_MINI_HEIGHT_PX,
} from "@/lib/whatsNewCardStyle"
import { CardSkeleton, EmptyCard } from "./shared"
import { useCardPager } from "./pager"
import { SpeakingLightCard } from "./SpeakingLightCard"
import { SpeakingGravityCard } from "./SpeakingGravityCard"
import { PalantirCard } from "./PalantirCard"
import { WhatsNewMiniCard } from "./MiniCard"

const VARIANTS = {
  speakinglight: SpeakingLightCard,
  speakinggravity: SpeakingGravityCard,
  palantir: PalantirCard,
}

const SKELETON_PX = WHATS_NEW_CARD_HEIGHT_PX


export default function WhatsNewCard({
  active = false,
  styleId,
  preview = false,
  mini = false,
  onMinimize,
  onRestore,
}) {
  const { t, locale } = useLocale()
  const navigate = useNavigate()
  const chosen = useWhatsNewCardStyle()
  const id = styleId ?? chosen
  const feed = useWhatsNewFeed(3)
  const pager = useCardPager(feed.entries.length)

  if (!feed.loaded) {
    return <CardSkeleton heightPx={mini ? WHATS_NEW_MINI_HEIGHT_PX : (SKELETON_PX[id] ?? 226)} />
  }
  if (feed.entries.length === 0) return <EmptyCard icon={SparklesIcon} />

  if (mini) {
    return (
      <WhatsNewMiniCard
        t={t}
        locale={locale}
        entry={feed.entries[0]}
        unread={feed.unread}
        active={active}
        onGo={(to) => navigate(to)}
        onRestore={onRestore}
        variant={id === "speakinggravity" ? "gravity" : ""}
      />
    )
  }

  const Variant = VARIANTS[id] ?? VARIANTS[DEFAULT_WHATS_NEW_CARD_STYLE]
  const entry = feed.entries[pager.index]
  return (
    <Variant
      t={t}
      locale={locale}
      entries={feed.entries}
      entry={entry}
      index={pager.index}
      isUnread={feed.unreadIds.includes(entry.id)}
      unreadIds={feed.unreadIds}
      unread={feed.unread}
      active={active}
      preview={preview}
      onSelect={pager.setIndex}
      onNext={pager.next}
      onOpenAll={() => navigate("/whats-new")}
      onGo={(to) => navigate(to)}
      onMinimize={onMinimize}
    />
  )
}
