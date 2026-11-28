import { Suspense, lazy } from "react"
import { useLocale } from "@/hooks/useLocale"
import { useWhatsNewCardStyle } from "@/hooks/useWhatsNewCardStyle"
import {
  DEFAULT_WHATS_NEW_CARD_STYLE,
  WHATS_NEW_CARD_HEIGHT_PX,
  WHATS_NEW_CARD_STYLES,
  writeWhatsNewCardStyle,
} from "@/lib/whatsNewCardStyle"
import { CardSkeleton } from "@/components/changelog/card/shared"
import { cn } from "@/lib/utils"

/**
 * Tercihler → "Yenilikler kartı": iki görünüm, CANLI önizlemeyle.
 *
 * ⚠️ **ÖNİZLEME GERÇEK KARTTIR, resmi değil.** Her seçenek `WhatsNewCard`ı
 * o görünümle, gerçek kayıtlarla ve seçili paletle çizip küçültür. İkinci bir "küçük resim" tasarımı zamanla karttan ayrışırdı
 * — kullanıcının seçtiği şey tam olarak sidebar'da göreceği şey.
 *
 * ⚠️ Önizleme ETKİLEŞİMSİZDİR (`inert`): içindeki düğmeler sekmeyle
 * gezilebilir ve tıklanabilir kalsaydı seçici, iki kartın düğmelerini de
 * odak sırasına sokardı. Seçim dış çerçevenin kendisi (tek `button`).
 *
 * Ölçek `transform`la: kartın kendi kutusu 224px kalır (sidebar'daki
 * genişlik — dar kip eşiği vs. aynı), çerçeve sabit yüksekliği kırpar.
 */
const WhatsNewCard = lazy(() => import("@/components/changelog/card/WhatsNewCard"))

/**
 * ⚠️ ÇERÇEVE EN UZUN KARTA GÖRE HESAPLANIR, tahmin edilmez: ölçülen kart
 * boyları `WHATS_NEW_CARD_HEIGHT_PX`te, çerçeve = en uzunu × ölçek + üst
 * dolgu. Kartlar farklı boyda (Lansman 209 · AI Hub 270) ve hepsi aynı
 * çerçevede durur; kısa kart çerçevenin üstüne oturur, altı sidebar zemini
 * kalır — önizlenen şey zaten "sidebar'daki kart". Ölçek küçültülünce
 * (0,72 → 0,62) kart GÖRSEL olarak daralır ama düzen kutusu 224 kalır;
 * bu yüzden sarmalayıcı ölçekli genişliği alır ve hücrede ortalanır.
 */
const SCALE = 0.62
const CARD_W = 224
const PAD_TOP = 8
const FRAME_H = Math.ceil(Math.max(...Object.values(WHATS_NEW_CARD_HEIGHT_PX)) * SCALE) + PAD_TOP

export function WhatsNewCardPicker() {
  const { t } = useLocale()
  const chosen = useWhatsNewCardStyle()
  return (
    <div role="radiogroup" aria-label={t("profile.prefs.whatsNewCard")} className="grid gap-3 @[520px]/profile:grid-cols-2">
      {WHATS_NEW_CARD_STYLES.map((id) => {
        const selected = id === chosen
        return (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => writeWhatsNewCardStyle(id)}
            className={cn(
              "group/opt flex flex-col overflow-hidden rounded-xl border text-left transition",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
              selected
                ? "border-brand/50 bg-brand-soft/30 shadow-sm"
                : "border-border bg-card hover:border-brand/30 hover:bg-foreground/[0.03]",
            )}
          >
            <div
              inert
              aria-hidden="true"
              style={{ height: FRAME_H, paddingTop: PAD_TOP }}
              className="relative w-full overflow-hidden border-b border-border/60 bg-sidebar"
            >
              <div className="mx-auto" style={{ width: Math.round(CARD_W * SCALE) }}>
                <div
                  style={{ width: CARD_W, transform: `scale(${SCALE})`, transformOrigin: "top left" }}
                  className="pointer-events-none"
                >
                  <Suspense fallback={<CardSkeleton heightPx={WHATS_NEW_CARD_HEIGHT_PX[id] ?? 220} />}>
                    <WhatsNewCard styleId={id} preview />
                  </Suspense>
                </div>
              </div>
            </div>
            <div className="flex items-center justify-between gap-2 px-3 py-2">
              <span className={cn("text-[0.8125rem]", selected ? "font-semibold text-brand-deep" : "font-medium text-foreground/80")}>
                {t(`whatsNew.card.style.${id}`)}
              </span>
              {id === DEFAULT_WHATS_NEW_CARD_STYLE && (
                <span className="rounded-full border border-border bg-muted/40 px-1.5 py-0.5 text-[0.625rem] font-medium text-muted-foreground">
                  {t("profile.prefs.whatsNewCardDefault")}
                </span>
              )}
            </div>
          </button>
        )
      })}
    </div>
  )
}
