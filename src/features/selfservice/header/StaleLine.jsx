import { useId, useState } from "react"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { HugeiconsIcon } from "@hugeicons/react"
import Clock01Icon from "@hugeicons/core-free-icons/Clock01Icon"
import { ErrorCause } from "@/components/common/ErrorCause"
import { RefreshButton } from "@/components/common/RefreshButton"
import { useLocale } from "@/hooks/useLocale"
import { cn } from "@/lib/utils"
import { usePhone } from "../layout/phone"
import { updatedText } from "../period/updatedText"

const EASE = [0.23, 1, 0.32, 1]

/**
 * Yenileme düştü ama elde son başarılı liste var (`useSelfService` › `pollFailed`): liste yerinde
 * kalır, bu satır kısaca listenin saatini söyler. Neden ve teknik kod yalnız Ayrıntı'yla açılır.
 * Yeniden deneme sürerken yalnız "Yeniden deneniyor…" der (üstteki ERP yavaş şeridiyle çelişmesin).
 * Yeni talep gözcüsünün satırıyla (`RequestWatchLine`) aynı yerde ve aynı ailede.
 */
export function StaleLine({ at, detail, busy, onRefresh }) {
  const { t, locale } = useLocale()
  const phone = usePhone()
  const reduce = useReducedMotion()
  const [open, setOpen] = useState(false)
  const id = useId()
  const time = updatedText(at, locale)
  return (
    <div
      className={cn(
        "mt-5 rounded-2xl border py-1 pe-1 ps-2 text-[0.8125rem] text-foreground/80",
        phone ? "border-transparent bg-muted/60" : "border-border/70 bg-card",
      )}
    >
      <div className="flex min-w-0 items-center gap-2">
        <span className="grid size-7 shrink-0 place-items-center rounded-full text-warning-ink">
          <HugeiconsIcon
            icon={Clock01Icon}
            aria-hidden="true"
            strokeWidth={1.9}
            className="size-4"
          />
        </span>
        <p role="status" dir="auto" className="min-w-0 flex-1 py-1 text-left leading-snug">
          {/* Deneme sürerken "birazdan yeniden dene" demez: kişi zaten deniyor. */}
          {busy
            ? t("selfService.stale.retrying")
            : t(time ? "selfService.stale.text" : "selfService.stale.textNoTime", { time })}
          {detail && !busy && (
            <>
              {" "}
              <button
                type="button"
                aria-expanded={open}
                aria-controls={id}
                onClick={() => setOpen((v) => !v)}
                className="relative py-0.5 font-semibold text-brand-ink underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 pointer-coarse:after:absolute pointer-coarse:after:-inset-3"
              >
                {t("selfService.stale.details")}
              </button>
            </>
          )}
        </p>
        <RefreshButton
          onRefresh={onRefresh}
          busy={busy}
          iconOnly={phone}
          label={t("selfService.stale.retry")}
          className="shrink-0"
        />
      </div>
      <AnimatePresence initial={false}>
        {open && detail && !busy && (
          <motion.div
            id={id}
            initial={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
            animate={reduce ? { opacity: 1 } : { height: "auto", opacity: 1 }}
            exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: EASE }}
            className="overflow-hidden"
          >
            <ErrorCause detail={detail} className="pb-2 pe-3 ps-9" />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
