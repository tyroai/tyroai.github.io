import { HugeiconsIcon } from "@hugeicons/react"
import { useLocale } from "@/hooks/useLocale"


export function EmptyCard({ icon }) {
  const { t } = useLocale()
  return (
    <div className="rounded-2xl border border-sidebar-border bg-card px-4 py-5 text-center">
      <span
        aria-hidden="true"
        className="mx-auto mb-2 grid size-8 place-items-center rounded-xl bg-brand-soft/60 text-brand ring-1 ring-brand/15"
      >
        <HugeiconsIcon icon={icon} className="size-4" strokeWidth={2} />
      </span>
      <p className="text-[0.78125rem] font-semibold text-foreground">{t("whatsNew.card.empty")}</p>
      <p className="mt-0.5 text-[0.6875rem] leading-snug text-foreground/[0.55]">{t("whatsNew.card.emptyBody")}</p>
    </div>
  )
}

export function CardSkeleton({ heightPx }) {
  return (
    <div
      aria-hidden="true"
      style={{ height: `${heightPx / 16}rem` }}
      className="animate-pulse rounded-2xl border border-sidebar-border bg-card motion-reduce:animate-none"
    />
  )
}
