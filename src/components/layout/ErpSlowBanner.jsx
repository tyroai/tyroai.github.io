import { motion, useReducedMotion } from "motion/react"
import { HugeiconsIcon } from "@hugeicons/react"
import HourglassIcon from "@hugeicons/core-free-icons/HourglassIcon"
import { useLocale } from "@/hooks/useLocale"

/**
 * ERP YAVAŞ — Self Servis görevlisine giden bir istek 10 saniyeyi geçince üst çubuğun altında tek
 * şerit (`lib/slowRequests`). Microsoft 365 şeridiyle aynı aile; kapatma düğmesi yok, istek
 * bitince kendiliğinden kalkar. Tembel yüklenir: ilk pakete girmez.
 */
export default function ErpSlowBanner() {
  const { t } = useLocale()
  const reduce = useReducedMotion()
  return (
    <motion.div
      role="status"
      aria-live="polite"
      initial={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
      animate={reduce ? { opacity: 1 } : { height: "auto", opacity: 1 }}
      exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
      transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
      className="shrink-0 overflow-hidden"
    >
      <div className="mx-3 mt-2 flex items-center gap-3 rounded-tile bg-foreground/[0.045] px-3 py-2.5 md:mx-4">
        <span
          aria-hidden="true"
          className="grid size-8 shrink-0 place-items-center rounded-full bg-warning/15 text-warning-ink"
        >
          <HugeiconsIcon icon={HourglassIcon} className="size-[1.125rem]" strokeWidth={1.9} />
        </span>
        <p className="min-w-0 flex-1 text-callout leading-snug">
          <span className="font-semibold text-foreground">{t("health.erpSlow.title")}</span>{" "}
          <span className="text-foreground/75">{t("health.erpSlow.body")}</span>
        </p>
      </div>
    </motion.div>
  )
}
