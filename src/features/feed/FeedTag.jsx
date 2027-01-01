import { HugeiconsIcon } from "@hugeicons/react"
import UserStar01Icon from "@hugeicons/core-free-icons/UserStar01Icon"
import { useLocale } from "@/hooks/useLocale"
import { accentColor } from "@/lib/feedPolicy"
import { cn } from "@/lib/utils"

export function FeedTag({ tag, accent, className }) {
  const { t, locale } = useLocale()
  return (
    <span
      lang={locale}
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full bg-brand-soft px-2 py-0.5",
        "text-[0.6875rem] font-semibold tracking-[0.01em] text-brand-on-soft",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="size-1.5 rounded-full"
        style={{ background: accentColor(accent) }}
      />
      {t(`feed.tag.${tag}`)}
    </span>
  )
}

export function ForYouTag({ className }) {
  const { t, locale } = useLocale()
  return (
    <span
      lang={locale}
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-full bg-brand/[0.1] px-2 py-0.5",
        "text-[0.6875rem] font-semibold tracking-[0.01em] text-brand-ink",
        className,
      )}
    >
      <HugeiconsIcon icon={UserStar01Icon} className="size-3" strokeWidth={2} aria-hidden="true" />
      {t("feed.section.important")}
    </span>
  )
}
