import { HugeiconsIcon } from "@hugeicons/react"
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon"
import ArrowExpand02Icon from "@hugeicons/core-free-icons/ArrowExpand02Icon"
import { MiniOrb } from "./MiniOrb"
import { pick } from "../entryText"
import { cn } from "@/lib/utils"
import "./SpeakingVariants.css"

export function WhatsNewMiniCard({ t, locale, entry, unread, active, variant, onGo, onRestore }) {
  const title = pick(entry.title, locale)
  return (
    <div
      className={cn(
        "wn-mini group relative flex w-full items-center gap-2.5 rounded-xl border p-2 text-left transition",
        "focus-within:ring-2 focus-within:ring-brand/40",
        variant === "gravity" && "wn-mini--gravity",
        active && "ring-1 ring-brand/45",
      )}
    >
      <span className="relative shrink-0">
        <MiniOrb />
        {unread > 0 && (
          <span className="wn-mini-badge absolute -top-0.5 -right-0.5 grid min-w-4 place-items-center rounded-full px-1 text-[0.5625rem] font-bold leading-4">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </span>

      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        {
}
        <span
          lang={locale}
          className="wn-mini-eyebrow truncate whitespace-nowrap text-[0.59375rem] font-semibold uppercase tracking-[0.1em]"
        >
          {t("whatsNew.title")}
        </span>
        {
}
        <span className="wn-mini-title line-clamp-2 text-[0.75rem] font-medium leading-[1.3]">
          {title}
        </span>
      </span>

      <button
        type="button"
        onClick={() => onGo(`/whats-new#${entry.id}`)}
        className="absolute inset-0 rounded-xl focus-visible:outline-none"
      >
        <span className="sr-only">{`${t("whatsNew.title")}: ${title}`}</span>
      </button>

      {onRestore ? (
        <button
          type="button"
          onClick={onRestore}
          aria-label={t("whatsNew.card.maximize")}
          className={cn(
            "wn-mini-ctl relative z-10 grid shrink-0 place-items-center rounded-md transition",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
            "[min-height:max(1.75rem,28px)] [min-width:max(1.75rem,28px)]",
            "[@media(pointer:coarse)]:size-11",
          )}
        >
          <HugeiconsIcon icon={ArrowExpand02Icon} className="size-4" strokeWidth={2} />
        </button>
      ) : (
        <span className="wn-mini-ctl grid shrink-0 place-items-center [min-height:max(1.75rem,28px)] [min-width:max(1.75rem,28px)]">
          <HugeiconsIcon icon={ArrowRight01Icon} className="size-4" strokeWidth={2} aria-hidden="true" />
        </span>
      )}
    </div>
  )
}
