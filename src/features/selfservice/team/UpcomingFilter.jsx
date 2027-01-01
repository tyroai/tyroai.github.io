import { useReducedMotion } from "motion/react"
import { useLocale } from "@/hooks/useLocale"
import { cn } from "@/lib/utils"
import { number } from "../kinds"
import { TIMELINE_KINDS, toggleKind } from "../lib/timelineKinds"
import { kindLabel } from "./teamText"
import { FILTER_CHIP, KindMark } from "./TimelineLegend"

/** Basılan düğme şeridin ortasına gelir: solan uçta yarım kalmasın (sayfa dikeyde kaymaz). */
function center(el, behavior) {
  const strip = el.parentElement
  const box = strip.getBoundingClientRect()
  const r = el.getBoundingClientRect()
  strip.scrollBy({ left: r.left - box.left - (box.width - r.width) / 2, behavior })
}

/**
 * Yaklaşanlar'ın tür filtresi (telefon ve dar kap; genişte çizelgenin göstergesi süzer): başlığın
 * altında yana kayan düğmeler, "Tümü" başta. Yalnız dönemde kaydı olan türler, sayılarıyla; seçili
 * tür kaydı olmayan döneme geçilince de görünür kalır. Tek tür varsa seçilecek bir şey yok, çizilmez.
 */
export function UpcomingFilter({ counts, picked, onPick, className }) {
  const { t, locale } = useLocale()
  const reduce = useReducedMotion()
  const kinds = TIMELINE_KINDS.filter((kind) => counts.has(kind) || picked.includes(kind))
  if (kinds.length < 2 && !picked.length) return null
  const chip = (on) =>
    cn(
      FILTER_CHIP,
      "shrink-0 whitespace-nowrap",
      on ? "bg-muted text-foreground" : "text-muted-foreground hover:bg-accent/50",
    )
  return (
    <div
      role="group"
      aria-label={t("selfService.team.timeline.legend.filter")}
      // Sağ uç solar: şeridin devamı olduğu kesik düğmeden anlaşılır.
      className={cn(
        "flex min-w-0 items-center gap-1 overflow-x-auto overscroll-x-contain py-0.5 pe-8 [mask-image:linear-gradient(to_right,#000_calc(100%-2rem),transparent)] [scrollbar-width:none] rtl:[mask-image:linear-gradient(to_left,#000_calc(100%-2rem),transparent)] [&::-webkit-scrollbar]:hidden",
        className,
      )}
    >
      <button
        type="button"
        aria-pressed={!picked.length}
        onClick={() => onPick([])}
        className={chip(!picked.length)}
      >
        {t("selfService.team.timeline.legend.any")}
      </button>
      {kinds.map((kind) => (
        <button
          key={kind}
          type="button"
          aria-pressed={picked.includes(kind)}
          onClick={(e) => {
            center(e.currentTarget, reduce ? "auto" : "smooth")
            onPick(toggleKind(picked, kind))
          }}
          className={chip(picked.includes(kind))}
        >
          <KindMark kind={kind} />
          {kindLabel(kind, t)}
          <span className="tabular-nums">{number(counts.get(kind) ?? 0, locale)}</span>
        </button>
      ))}
    </div>
  )
}
