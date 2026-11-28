import { useRef } from "react"
import CalendarAdd01Icon from "@hugeicons/core-free-icons/CalendarAdd01Icon"
import CloudServerIcon from "@hugeicons/core-free-icons/CloudServerIcon"
import Mail01Icon from "@hugeicons/core-free-icons/Mail01Icon"
import { NotchShell } from "@/components/layout/NotchShell"
import { RailButton } from "@/components/layout/RailButton"
import { useEdgeNotchDesign } from "@/hooks/useEdgeNotchDesign"
import { useLocale } from "@/hooks/useLocale"
import { useWhatsNewCardStyle } from "@/hooks/useWhatsNewCardStyle"
import {
  DEFAULT_EDGE_NOTCH_DESIGN,
  EDGE_NOTCH_DESIGNS,
  writeEdgeNotchDesign,
} from "@/lib/edgeNotchDesign"
import { NOTCH_SHELL_CLASS } from "@/lib/edgeNotchGeometry"
import { cn } from "@/lib/utils"

/** Ray ≈ 298 + 104 taşma → 402 × ölçek (`scale-50`). */
const FRAME_H = Math.round(402 * 0.5) + 8

/**
 * Tercihler → "Sağ kenar çentiği": üç kabuk, tyro'nınki gibi CANLI önizlemeyle. Önizleme gerçek
 * kabuktur (`NotchShell` + `RailButton`), sayılar sabit örnek (2 · 5 · 0): %40 halka, tam halka,
 * boş halka. Arkada sayfayı temsil eden bir zemin var — cam kabuğun anlamı arkasını geçirmek.
 *
 * ⚠️ Kök `<button>` DEĞİL: `RailButton` zaten düğme, iç içe düğme geçersiz. Seçimi yapan düğme
 * gerilmiş kaplama; önizleme `inert`. Ölçek `scale-50` ile, inline `transform` ile değil —
 * Tailwind'in `translate` özelliğiyle toplanıp rayı çerçeveden çıkarıyordu.
 */
export function EdgeNotchDesignPicker() {
  const { t } = useLocale()
  const chosen = useEdgeNotchDesign()
  const cardVariant = useWhatsNewCardStyle() === "speakinglight" ? "light" : "gravity"
  const refs = useRef([])
  // Radyo grubu: tek sekme durağı, oklar seçimi değiştirir.
  const onKeyDown = (index) => (e) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
    if (!step) return
    e.preventDefault()
    const next = (index + step + EDGE_NOTCH_DESIGNS.length) % EDGE_NOTCH_DESIGNS.length
    writeEdgeNotchDesign(EDGE_NOTCH_DESIGNS[next])
    refs.current[next]?.focus()
  }

  return (
    <div
      role="radiogroup"
      aria-label={t("profile.prefs.notchDesign")}
      className="grid grid-cols-3 gap-2 @[520px]/profile:gap-3"
    >
      {EDGE_NOTCH_DESIGNS.map((id, index) => {
        const selected = id === chosen
        return (
          <div
            key={id}
            className={cn(
              "relative flex flex-col overflow-hidden rounded-xl border transition",
              selected
                ? "border-brand/50 bg-brand-soft/30 shadow-sm"
                : "border-border bg-card hover:border-brand/30 hover:bg-foreground/[0.03]",
            )}
          >
            <div
              inert
              aria-hidden="true"
              style={{ height: FRAME_H }}
              className="pointer-events-none relative overflow-hidden border-b border-border/60 bg-background"
            >
              <div className="absolute -left-6 top-3 size-28 rounded-full bg-[radial-gradient(circle_at_35%_35%,var(--brand-via),transparent_68%)] opacity-60 blur-[2px]" />
              <div className="absolute left-4 top-[22%] h-2 w-[46%] rounded bg-foreground/[0.08]" />
              <div className="absolute left-4 top-[34%] h-2 w-[62%] rounded bg-foreground/[0.06]" />
              <div className="absolute left-4 top-[46%] h-2 w-[38%] rounded bg-foreground/[0.06]" />
              <div className="absolute left-4 top-[62%] h-10 w-[58%] rounded-lg bg-[linear-gradient(135deg,var(--brand-from),var(--brand-to))] opacity-70" />
              <div className="absolute right-0 top-1/2 origin-right -translate-y-1/2 scale-50">
                <NotchShell
                  design={id}
                  cardVariant={cardVariant}
                  className={cn(NOTCH_SHELL_CLASS, "w-[5.625rem]")}
                >
                  <RailButton icon={Mail01Icon} label={t("notch.mail")} count={2} accent="var(--notch-hot-1)" delay={0} tabIndex={-1} />
                  <RailButton icon={CalendarAdd01Icon} label={t("notch.calendar")} count={5} accent="var(--notch-hot-2)" delay={0} tabIndex={-1} />
                  <RailButton icon={CloudServerIcon} label={t("notch.files")} count={0} accent="var(--notch-hot-3)" delay={0} tabIndex={-1} />
                </NotchShell>
              </div>
            </div>
            {/* Dar kapta üç küçük resim yan yana: ad kalır, tarif gizlenir. */}
            <div className="flex flex-wrap items-start justify-between gap-x-2 gap-y-1 px-2.5 py-2 @[520px]/profile:flex-nowrap @[520px]/profile:px-3">
              <div className="min-w-0">
                <p
                  className={cn(
                    "text-[0.8125rem]",
                    selected ? "font-semibold text-foreground" : "font-medium text-foreground/80",
                  )}
                >
                  {t(`profile.prefs.notchDesign.${id}`)}
                </p>
                <p className="mt-0.5 hidden text-[0.6875rem] leading-snug text-muted-foreground @[520px]/profile:block">
                  {t(`profile.prefs.notchDesign.${id}Hint`)}
                </p>
              </div>
              {id === DEFAULT_EDGE_NOTCH_DESIGN && (
                <span className="shrink-0 rounded-full border border-border bg-muted/40 px-1.5 py-0.5 text-[0.625rem] font-medium text-muted-foreground">
                  {t("profile.prefs.whatsNewCardDefault")}
                </span>
              )}
            </div>
            <button
              ref={(el) => (refs.current[index] = el)}
              type="button"
              role="radio"
              aria-checked={selected}
              tabIndex={selected ? 0 : -1}
              onKeyDown={onKeyDown(index)}
              onClick={() => writeEdgeNotchDesign(id)}
              className="absolute inset-0 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
            >
              <span className="sr-only">{t(`profile.prefs.notchDesign.${id}`)}</span>
            </button>
          </div>
        )
      })}
    </div>
  )
}
