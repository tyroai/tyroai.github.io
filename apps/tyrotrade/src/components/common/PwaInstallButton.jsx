import { motion, AnimatePresence } from "motion/react"
import { HugeiconsIcon } from "@hugeicons/react"
import Download01Icon from "@hugeicons/core-free-icons/Download01Icon"
import { useLocale } from "@/hooks/useLocale"
import { usePwaInstall } from "@/hooks/usePwaInstall"
import { startInstall } from "@/lib/pwaInstall"
import { cn } from "@/lib/utils"

/**
 * Yardım sayfasındaki kurulum kartı. Kurulum isteği `lib/pwaInstall`te açılışta yakalanır;
 * bu kart sonradan açılsa da isteği kaçırmaz. iPhone/iPad Safari'de iki adımlı tarifi açar.
 */
export function PwaInstallButton({ className }) {
  const { t } = useLocale()
  const { canPrompt, ios } = usePwaInstall()

  if (!canPrompt && !ios) return null

  return (
    <AnimatePresence>
      <motion.button
        type="button"
        onClick={startInstall}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 8 }}
        transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
        className={cn(
          "group flex items-center justify-between gap-3 rounded-2xl border border-border bg-card p-5 text-left transition-all duration-200 hover:border-brand/40 hover:shadow-lg",
          className,
        )}
      >
        <div className="flex items-center gap-3">
          <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand-from via-brand-via to-brand-to text-white shadow-sm">
            <HugeiconsIcon icon={Download01Icon} className="size-5" strokeWidth={1.6} />
          </div>
          <div className="space-y-0.5">
            <p className="text-sm font-semibold leading-tight">{t("pwa.install.title")}</p>
            <p className="text-xs text-muted-foreground">{t("pwa.install.subtitle")}</p>
          </div>
        </div>
        <span className="text-xs font-medium text-brand-deep">{t("pwa.install.cta")}</span>
      </motion.button>
    </AnimatePresence>
  )
}
