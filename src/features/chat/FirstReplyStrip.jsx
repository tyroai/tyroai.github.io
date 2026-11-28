import { lazy, Suspense } from "react"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { HugeiconsIcon } from "@hugeicons/react"
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon"
import { TOAST_SURFACE } from "@/components/common/toastSurface"
import { useLocale } from "@/hooks/useLocale"
import { cn } from "@/lib/utils"
import { hideFirstReplyNotice, useFirstReplyNotice } from "./lib/firstReplyNotice"

// Küre paketi yalnız şerit göründüğünde iner (veri yenileme bildirimindeki kararın aynısı).
const ThinkingOrb = lazy(() => import("thinking-orbs").then((m) => ({ default: m.ThinkingOrb })))

/**
 * "Asistan çalışıyor" — önceki bildirimin küresi, başlığı, açıklaması ve koyu cam yüzeyi; ama
 * yüzen kart değil, başlığın çizgisine yapışık siyah bant (ürün sahibi: "çizginin altında siyah
 * şerit bant olarak gömülü"): üst köşeler düz, gölgesiz, sohbet genişliğinde; mesajların üstüne
 * biner (içerik itilmez); sağda × hemen kapatır. Yukarıdan açılarak gelir.
 * `theme="dark"` SABİT: yüzey her iki temada da koyu; orbun `auto` modu sayfanın `.dark`
 * sınıfına bakıp açık temada koyu mürekkep çizerdi.
 */
export function FirstReplyStrip() {
  const { t } = useLocale()
  const shown = useFirstReplyNotice()
  const reduce = useReducedMotion()
  const title = t("chat.firstReply.title")
  return (
    <AnimatePresence initial={false}>
      {shown && (
        <motion.div
          key="first-reply"
          initial={reduce ? { opacity: 0 } : { opacity: 0, clipPath: "inset(0 0 100% 0)" }}
          animate={{ opacity: 1, clipPath: "inset(0 0 0% 0)" }}
          exit={{ opacity: 0, transition: { duration: 0.12, ease: [0.23, 1, 0.32, 1] } }}
          transition={{ duration: reduce ? 0.15 : 0.22, ease: [0.23, 1, 0.32, 1] }}
          // Bant: başlığın çizgisine değer (çizginin 1 px altı), üst köşeler düz, gölge ve halka yok.
          className={cn(
            TOAST_SURFACE,
            // Opak: arkadaki mesaj bandın içinden görünmesin (bildirimin camı yarı saydamdı).
            "absolute inset-x-0 top-[calc(100%+1px)] z-20 mb-0 w-auto gap-3 rounded-t-none rounded-b-xl bg-[oklch(0.19_0.02_250)] py-1.5 ps-2 pe-1.5 shadow-none ring-0 backdrop-blur-none",
          )}
        >
          {/* İnce bant: rozet = orb, paketin kendi 32 px boyu (paket yalnız 64 · 32 · 20 taşır;
              ölçekli 64 küçük kutuda kayıp kesiliyordu). */}
          <div className="relative size-8 shrink-0">
            <span
              aria-hidden="true"
              className="absolute -inset-1 rounded-2xl bg-[var(--badge)]/20 blur-md"
            />
            <span
              role="status"
              aria-label={title}
              className="relative grid size-full place-items-center"
            >
              <Suspense fallback={null}>
                <span className="grid place-items-center">
                  <ThinkingOrb
                    state="composing"
                    size={32}
                    speed={1.2}
                    theme="dark"
                    aria-hidden="true"
                  />
                </span>
              </Suspense>
            </span>
          </div>
          {/* Geniş yerde başlık ve açıklama tek satırda yan yana; dar yerde açıklama alta kayar. */}
          <div className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-2">
            <p className="text-[0.8125rem] font-semibold tracking-tight text-white">{title}</p>
            <p className="text-[0.75rem] leading-snug text-white/60">{t("chat.firstReply.body")}</p>
          </div>
          <button
            type="button"
            onClick={hideFirstReplyNotice}
            aria-label={t("chat.notify.action.dismiss")}
            className="relative grid size-7 shrink-0 place-items-center rounded-full text-white/60 transition-colors hover:bg-white/10 hover:text-white pointer-coarse:after:absolute pointer-coarse:after:-inset-2"
          >
            <HugeiconsIcon icon={Cancel01Icon} className="size-3.5" strokeWidth={2} />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
