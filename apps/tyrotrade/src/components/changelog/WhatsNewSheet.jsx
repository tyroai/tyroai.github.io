import { useRef } from "react"
import { motion, useReducedMotion } from "motion/react"
import { HugeiconsIcon } from "@hugeicons/react"
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon"
import { BrandText } from "@/components/brand/BrandText"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { useLocale } from "@/hooks/useLocale"
import { ReadingOrb } from "./card/ReadingOrb"
import { KindTile } from "./KindBadge"
import { kindText, pick } from "./entryText"
import "./WhatsNewSheet.css"

/**
 * Yenilikler penceresinin görünümü: Apple'ın "What's New" sayfası kalıbı (HIG · Onboarding, Sheets,
 * Buttons). Ortada okuyan maskot ve büyük başlık, altında simgeli kısa satırlar, en altta TEK varsayılan
 * düğme ("Devam"; Return ona basar). Çarpı yok: her çıkış (Devam · Esc · dışarı · "Tümünü gör") aynı
 * şeyi söyler, okundu. Karar mantığı `WhatsNewDialog`ta; burası yalnız çizer.
 */
export function WhatsNewSheet({ mode, items, max, onClose, onGo }) {
  const { t, locale } = useLocale()
  const reduce = useReducedMotion()
  const primary = useRef(null)
  const extra = items.length - max

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      {/* `sm:` önekli genişlik: varsayılan `sm:max-w-sm`i tailwind-merge ancak aynı varyantla ezer. */}
      <DialogContent
        showCloseButton={false}
        // Sayfa penceresi arkayı hafif karartır: bağlam görünür kalır, pencere yine öne çıkar.
        overlayClassName="bg-black/30 supports-backdrop-filter:backdrop-blur-[2px] dark:bg-black/55"
        onOpenAutoFocus={(e) => {
          e.preventDefault()
          primary.current?.focus()
        }}
        className="wn-sheet flex max-h-[min(40rem,calc(100dvh-2rem))] flex-col gap-0 overflow-hidden p-0 pb-0 ring-0 sm:max-h-[min(40rem,calc(100dvh-4rem))] sm:max-w-[30rem] sm:pb-0"
      >
        {/* Ortada gazete okuyan maskot (menüdeki Yenilikler satırının aynısı), altında logo yazısı ve büyük
            başlık. Zemin ve hale `WhatsNewSheet.css`te. */}
        <header className="wn-sheet-head flex flex-col items-center px-8 pt-7 text-center">
          <motion.span
            aria-hidden="true"
            initial={{ opacity: 0, scale: reduce ? 1 : 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.45, ease: [0.2, 0.8, 0.2, 1] }}
            className="wn-sheet-orb"
          >
            <span>
              <ReadingOrb paused={!!reduce} />
            </span>
          </motion.span>
          <span className="mt-3 flex h-4 items-center">
            <BrandText className="!h-[0.9375rem]" />
          </span>
          <DialogTitle className="wn-sheet-title mt-1.5 font-bold">
            {t("whatsNew.title")}
          </DialogTitle>
          <DialogDescription className="mt-1.5 max-w-[22rem] text-[0.8125rem] leading-[1.25rem] text-muted-foreground">
            {mode === "catchup"
              ? t("whatsNew.dialog.introSubtitle")
              : t("whatsNew.dialog.subtitle", { n: items.length })}
          </DialogDescription>
        </header>

        <ul className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-8 pb-3 pt-7 wn-sheet-list">
          {items.slice(0, max).map((e, i) => (
            <motion.li
              key={e.id}
              initial={{ opacity: 0, y: reduce ? 0 : 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.32, delay: 0.08 + i * 0.05, ease: [0.2, 0.8, 0.2, 1] }}
              className="flex items-start gap-3.5"
            >
              <KindTile kind={e.kind} className="size-9 rounded-[0.625rem] bg-current/12 ring-current/10 [&_svg]:size-[1.125rem]" />
              <div className="min-w-0 flex-1">
                <p className="text-[0.6875rem] font-medium leading-4 text-muted-foreground">{kindText(t, e.kind)}</p>
                <p className="text-[0.8125rem] font-semibold leading-[1.125rem] tracking-[-0.006em] text-foreground">
                  {pick(e.title, locale)}
                </p>
                <p className="mt-0.5 text-[0.8125rem] leading-[1.25rem] text-muted-foreground">{pick(e.body, locale)}</p>
                {e.to && (
                  <button
                    type="button"
                    onClick={() => onGo(e.to)}
                    className="mt-1 inline-flex items-center gap-0.5 rounded text-[0.8125rem] font-medium text-brand outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring [@media(pointer:coarse)]:min-h-9"
                  >
                    {t("whatsNew.goLook")}
                    <HugeiconsIcon icon={ArrowRight01Icon} className="size-3.5" strokeWidth={2.2} />
                  </button>
                )}
              </div>
            </motion.li>
          ))}
        </ul>

        <footer className="flex flex-col items-stretch gap-1 px-8 pb-[max(env(safe-area-inset-bottom),1.5rem)] pt-4">
          <button
            ref={primary}
            type="button"
            onClick={onClose}
            className="h-10 rounded-[0.75rem] bg-primary text-[0.875rem] font-semibold text-primary-foreground shadow-sm outline-none transition hover:opacity-90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-popover active:scale-[0.985]"
          >
            {t("whatsNew.dialog.continue")}
          </button>
          <button
            type="button"
            onClick={() => onGo("/whats-new")}
            className="inline-flex h-9 items-center justify-center gap-1 rounded-[0.625rem] text-[0.8125rem] font-medium text-brand outline-none transition hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring"
          >
            {extra > 0 ? t("whatsNew.dialog.seeMore", { n: extra }) : t("whatsNew.seeAll")}
            <HugeiconsIcon icon={ArrowRight01Icon} className="size-3.5" strokeWidth={2.2} />
          </button>
        </footer>
      </DialogContent>
    </Dialog>
  )
}
