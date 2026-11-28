import { useEnergyOverviewStyle } from "@/hooks/useEnergyOverviewStyle"
import {
  DEFAULT_ENERGY_OVERVIEW_STYLE,
  ENERGY_OVERVIEW_STYLES,
  writeEnergyOverviewStyle,
} from "@/lib/energyOverviewStyle"
import { cn } from "@/lib/utils"
import { useEoLocale } from "@/nonagro/overview/strings"
import { GROUP_LABEL } from "./rows"

const box = (extra) => ({ background: "var(--plane-2)", borderRadius: "var(--thumb-r)", ...extra })
const row = { display: "flex", gap: "0.25rem" }

/** Yerleşimin şeması: gerçek sayfanın küçültülmüş kopyası değil, kart düzeninin iskeleti. */
function Thumb({ id }) {
  const widget = id === "widget"
  return (
    <div
      aria-hidden="true"
      style={{ "--thumb-r": widget ? "0.375rem" : "0.125rem", display: "grid", gap: "0.25rem", padding: "0.625rem", height: "6.5rem" }}
      className="border-b border-border/60 bg-sidebar"
    >
      {widget ? (
        <>
          <div style={{ ...row, flex: 1 }}>
            <div style={box({ flex: 1, height: "2.5rem" })} />
            <div style={box({ flex: 1, height: "2.5rem" })} />
          </div>
          <div style={row}>
            {[0, 1, 2].map((i) => (
              <div key={i} style={box({ flex: 1, height: "1rem" })} />
            ))}
          </div>
          <div style={row}>
            <div style={box({ flex: 7, height: "1rem" })} />
            <div style={box({ flex: 5, height: "1rem" })} />
          </div>
        </>
      ) : (
        <>
          <div style={box({ height: "1rem" })} />
          <div style={{ ...row, flex: 1 }}>
            <div style={{ flex: 2, display: "grid", gap: "0.25rem" }}>
              <div style={box({ height: "1.75rem" })} />
              <div style={box({ height: "1.5rem" })} />
            </div>
            <div style={{ flex: 1, display: "grid", gap: "0.25rem" }}>
              {[0, 1, 2].map((i) => (
                <div key={i} style={box({ height: "0.9375rem" })} />
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  )
}

/**
 * Görünüm → "tyroEnergy Overview görünümü": iki yerleşim; seçim anında uygulanır. Başlığı ve notu
 * da kendisi çizer: metinler Overview'un sözlüğünde (giriş paketine girmez).
 */
export function EnergyOverviewPicker() {
  const { t, locale } = useEoLocale()
  const chosen = useEnergyOverviewStyle()
  return (
    <section className="space-y-2">
      <h3 lang={locale} className={cn(GROUP_LABEL, "px-4")}>
        {t("profile.prefs.energyOverview")}
      </h3>
    <div role="radiogroup" aria-label={t("profile.prefs.energyOverview")} className="grid gap-3 @[520px]/profile:grid-cols-2">
      {ENERGY_OVERVIEW_STYLES.map((id) => {
        const selected = id === chosen
        return (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => writeEnergyOverviewStyle(id)}
            className={cn(
              "group/opt flex flex-col overflow-hidden rounded-xl border text-left transition",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
              selected
                ? "border-brand/50 bg-brand-soft/30 shadow-sm"
                : "border-border bg-card hover:border-brand/30 hover:bg-foreground/[0.03]",
            )}
          >
            <Thumb id={id} />
            <div className="flex items-center justify-between gap-2 px-3 py-2">
              <span>
                <span className={cn("block text-[0.8125rem]", selected ? "font-semibold text-brand-deep" : "font-medium text-foreground/80")}>
                  {t(`eo.style.${id}`)}
                </span>
                <span className="block text-xs text-muted-foreground">{t(`eo.style.${id}Hint`)}</span>
              </span>
              {id === DEFAULT_ENERGY_OVERVIEW_STYLE && (
                <span className="rounded-full border border-border bg-muted/40 px-1.5 py-0.5 text-[0.625rem] font-medium text-muted-foreground">
                  {t("profile.prefs.whatsNewCardDefault")}
                </span>
              )}
            </div>
          </button>
        )
      })}
    </div>
      <p className="px-4 text-xs leading-relaxed text-muted-foreground">{t("profile.prefs.energyOverviewHint")}</p>
    </section>
  )
}
