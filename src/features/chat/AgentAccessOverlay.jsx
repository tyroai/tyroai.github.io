import { HugeiconsIcon } from "@hugeicons/react"
import SquareLock01Icon from "@hugeicons/core-free-icons/SquareLock01Icon"
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon"
import { useLocale } from "@/hooks/useLocale"

export function AgentAccessOverlay({ onGoToCatalogue }) {
  const { t } = useLocale()
  return (
    <div className="absolute inset-0 z-30 grid place-items-center p-4">
      <div className="w-full max-w-sm rounded-2xl border border-border bg-card/95 p-6 text-center shadow-2xl ring-1 ring-foreground/5 backdrop-blur-sm">
        <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-brand-soft text-brand-on-soft">
          <HugeiconsIcon icon={SquareLock01Icon} className="size-6" strokeWidth={1.8} />
        </span>
        <h2 className="mt-4 text-[1rem] font-semibold tracking-tight">{t("chat.locked.title")}</h2>
        <p className="mt-2 text-[0.8125rem] leading-relaxed text-muted-foreground">
          {t("chat.locked.body")}
        </p>
        <button
          type="button"
          onClick={onGoToCatalogue}
          className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-brand-fill-deep px-4 py-2 text-[0.8125rem] font-medium text-white shadow-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [@media(pointer:coarse)]:min-h-11"
        >
          {t("lock.requestCta")}
          <HugeiconsIcon icon={ArrowRight01Icon} className="size-4 shrink-0" strokeWidth={2} />
        </button>
      </div>
    </div>
  )
}
