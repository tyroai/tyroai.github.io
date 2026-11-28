import { useRef } from "react"
// Metinler Overview seçicisinin tembel sözlüğünde: genel sözlük giriş paketine iner.
import { useEoLocale as useLocale } from "@/nonagro/overview/strings"
import { useTradeDesign } from "@/hooks/useTradeDesign"
import { DEFAULT_TRADE_DESIGN, TRADE_DESIGNS, writeTradeDesign } from "@/lib/tradeDesign"
import { cn } from "@/lib/utils"
import { GROUP_LABEL } from "./rows"

const block = (extra) => ({ background: "var(--plane-2)", borderRadius: "0.25rem", ...extra })

/** Tasarımın iskeleti: yenide başlık, özet şeridi ve düz gövde; eskide cam panel ve kart ızgarası. */
function Thumb({ id }) {
  const fresh = id === "new"
  return (
    <div
      aria-hidden="true"
      style={{ display: "grid", gap: "0.3125rem", padding: "0.625rem", height: "6.5rem", alignContent: "start" }}
      className="border-b border-border/60 bg-sidebar"
    >
      {fresh ? (
        <>
          <div style={{ display: "flex", gap: "0.25rem", alignItems: "center" }}>
            <div style={block({ width: "35%", height: "0.5rem" })} />
            <div style={{ flex: 1 }} />
            <div style={block({ width: "1.25rem", height: "0.5rem", borderRadius: "999px" })} />
            <div style={block({ width: "1.25rem", height: "0.5rem", borderRadius: "999px" })} />
          </div>
          <div style={block({ height: "1.625rem", borderRadius: "0.375rem" })} />
          <div style={block({ height: "0.25rem", width: "60%", background: "var(--brand-text, currentColor)", opacity: 0.35 })} />
          <div style={block({ height: "2rem", background: "transparent", borderBottom: "1px solid var(--plane-2)" })} />
        </>
      ) : (
        <>
          <div style={block({ height: "1.25rem", borderRadius: "0.5rem" })} />
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "0.25rem" }}>
            {[0, 1, 2, 3].map((i) => (
              <div key={i} style={block({ height: "1.125rem", borderRadius: "0.375rem" })} />
            ))}
          </div>
          <div style={block({ height: "2.5rem", borderRadius: "0.5rem" })} />
        </>
      )}
    </div>
  )
}

/**
 * Görünüm → "Trade sayfalarının tasarımı": E.M Bakış, Sefer Takibi, Sabit Giderler ve Projeler yeni
 * tasarımda (tyroEnergy'deki) ya da eski Trade ekranında. Eski tasarım karşılaştırma için açık
 * kalır; veri, hesap ve yetki iki tasarımda aynıdır. Seçim anında uygulanır.
 */
export function TradeDesignPicker() {
  const { t, locale } = useLocale()
  const chosen = useTradeDesign()
  const refs = useRef([])
  // Radyo grubu: oklar seçimi değiştirir.
  const onKeyDown = (index) => (e) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
    if (!step) return
    e.preventDefault()
    const next = (index + step + TRADE_DESIGNS.length) % TRADE_DESIGNS.length
    writeTradeDesign(TRADE_DESIGNS[next])
    refs.current[next]?.focus()
  }
  return (
    <section className="space-y-2">
      <h3 lang={locale} className={cn(GROUP_LABEL, "px-4")}>
        {t("profile.prefs.tradeDesign")}
      </h3>
      <div role="radiogroup" aria-label={t("profile.prefs.tradeDesign")} className="grid gap-3 @[520px]/profile:grid-cols-2">
        {TRADE_DESIGNS.map((id, index) => {
          const selected = id === chosen
          return (
            <button
              key={id}
              ref={(el) => (refs.current[index] = el)}
              type="button"
              role="radio"
              aria-checked={selected}
              tabIndex={selected ? 0 : -1}
              onClick={() => writeTradeDesign(id)}
              onKeyDown={onKeyDown(index)}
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
                    {t(`profile.prefs.tradeDesign.${id}`)}
                  </span>
                  <span className="block text-xs text-muted-foreground">{t(`profile.prefs.tradeDesign.${id}Hint`)}</span>
                </span>
                {id === DEFAULT_TRADE_DESIGN && (
                  <span className="shrink-0 rounded-full border border-border bg-muted/40 px-1.5 py-0.5 text-[0.625rem] font-medium text-muted-foreground">
                    {t("profile.prefs.whatsNewCardDefault")}
                  </span>
                )}
              </div>
            </button>
          )
        })}
      </div>
      <p className="px-4 text-xs leading-relaxed text-muted-foreground">{t("profile.prefs.tradeDesignHint")}</p>
    </section>
  )
}
