import { HugeiconsIcon } from "@hugeicons/react"
import Alert02Icon from "@hugeicons/core-free-icons/Alert02Icon"
import { useOnline } from "@/hooks/useOnline"
import { useLocale } from "@/hooks/useLocale"
import { coreMirrorFetchedAt } from "@/freight/lib/mirrorRefresh"

export function OfflineBanner() {
  const online = useOnline()
  const { t, locale } = useLocale()

  if (online) return null

  const stamp = coreMirrorFetchedAt()
  const asOf = stamp
    ? new Date(stamp).toLocaleString(locale === "tr" ? "tr-TR" : "en-GB", {
        day: "2-digit",
        month: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      })
    : null

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex shrink-0 items-center justify-center gap-2 bg-warning/15 px-3 py-1.5 text-[0.78125rem] font-medium text-foreground/80"
    >
      <HugeiconsIcon icon={Alert02Icon} className="size-3.5 shrink-0 text-warning" strokeWidth={2} />
      <span>
        {t("offline.banner")}
        {asOf ? ` — ${t("offline.asOf").replace("{when}", asOf)}` : ""}
      </span>
    </div>
  )
}
