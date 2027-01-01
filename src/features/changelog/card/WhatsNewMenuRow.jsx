import { useNavigate } from "react-router-dom"
import { DropdownMenuItem } from "@/components/ui/dropdown-menu"
import { useLocale } from "@/hooks/useLocale"
import { useWhatsNewFeed } from "@/features/changelog/hooks/useWhatsNewFeed"
import { ReadingOrb } from "./ReadingOrb"
import { pick } from "../entryText"

export default function WhatsNewMenuRow({ unread = 0 }) {
  const { t, locale } = useLocale()
  const navigate = useNavigate()
  const feed = useWhatsNewFeed(1)
  const entry = feed.entries[0] ?? null
  const latest = entry ? pick(entry.title, locale) : null

  return (
    <DropdownMenuItem
      textValue={t("whatsNew.title")}
      onClick={() => navigate(entry ? `/whats-new#${entry.id}` : "/whats-new")}
    >
      <span className="wn-menu-orb" aria-hidden="true">
        <ReadingOrb />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span>{t("whatsNew.title")}</span>
        {
}
        {latest && (
          <span className="line-clamp-2 text-[0.6875rem] leading-snug text-muted-foreground">
            {latest}
          </span>
        )}
      </span>
      {unread > 0 && (
        <>
          <span
            aria-hidden="true"
            className="ml-auto grid min-w-[1.125rem] shrink-0 place-items-center rounded-full bg-badge px-1 text-[0.6875rem] font-semibold leading-[1.125rem] tabular-nums !text-badge-foreground"
          >
            {unread > 9 ? "9+" : unread}
          </span>
          { }
          <span className="sr-only">{t("user.badge.news", { n: unread })}</span>
        </>
      )}
    </DropdownMenuItem>
  )
}
