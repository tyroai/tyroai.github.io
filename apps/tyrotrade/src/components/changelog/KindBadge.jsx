import { HugeiconsIcon } from "@hugeicons/react"
import SparklesIcon from "@hugeicons/core-free-icons/SparklesIcon"
import ChartUpIcon from "@hugeicons/core-free-icons/ChartUpIcon"
import Wrench01Icon from "@hugeicons/core-free-icons/Wrench01Icon"
import { useLocale } from "@/hooks/useLocale"
import { cn } from "@/lib/utils"
import { kindText } from "./entryText"

const KIND_STYLE = {
  feature: {
    icon: SparklesIcon,
    tone: "text-brand-ink",
    badge: "bg-brand-soft/70 text-brand",
    tile: "bg-brand-soft/60 text-brand ring-brand/15",
  },
  improvement: {
    icon: ChartUpIcon,
    tone: "text-pl-pos",
    badge: "bg-pl-pos/10 text-pl-pos",
    tile: "bg-pl-pos/10 text-pl-pos ring-pl-pos/15",
  },
  fix: {
    icon: Wrench01Icon,
    tone: "text-warning",
    badge: "bg-warning/15 text-warning",
    tile: "bg-warning/12 text-warning ring-warning/20",
  },
}

export function KindBadge({ kind }) {
  const { t, locale } = useLocale()
  const spec = KIND_STYLE[kind] ?? KIND_STYLE.improvement
  return (
    <span
      lang={locale}
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-full py-0.5 pl-1.5 pr-2 text-[0.65625rem] font-semibold",
        spec.badge,
      )}
    >
      <HugeiconsIcon icon={spec.icon} className="size-3" strokeWidth={2.2} />
      {t(`whatsNew.kind.${kind}`)}
    </span>
  )
}

export function KindLabel({ kind }) {
  const { t, locale } = useLocale()
  const spec = KIND_STYLE[kind] ?? KIND_STYLE.improvement
  return (
    <span
      lang={locale}
      className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground"
    >
      <HugeiconsIcon
        icon={spec.icon}
        aria-hidden="true"
        className={cn("size-3.5", spec.tone)}
        strokeWidth={2}
      />
      {kindText(t, kind, true)}
    </span>
  )
}

export function KindTile({ kind, className }) {
  const spec = KIND_STYLE[kind] ?? KIND_STYLE.improvement
  return (
    <span
      aria-hidden="true"
      className={cn("grid shrink-0 place-items-center rounded-lg ring-1", spec.tile, className)}
    >
      <HugeiconsIcon icon={spec.icon} className="size-3.5" strokeWidth={2} />
    </span>
  )
}
