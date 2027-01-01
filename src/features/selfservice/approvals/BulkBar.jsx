import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { HugeiconsIcon } from "@hugeicons/react"
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon"
import { ActionButton } from "@/components/common/ActionButton"
import { useLocale } from "@/hooks/useLocale"
import { countText } from "../kinds"
import { ACTION_ICON } from "./kindLook"
import { canAll } from "@/lib/approvals/model"

const EASE = [0.23, 1, 0.32, 1]

/**
 * Toplu işlem çubuğu — satırlar seçilince sayfanın altından yükselir (yüzen panel): kaç talep
 * seçili, seçimi kaldır, Reddet ve Onayla. Seçilenlerin hepsinde açık olmayan işlem kapalı ve
 * nedeni ipucunda. Yalnız masaüstü (dokunmatikte seçim kutusu yok).
 */
export function BulkBar({ items, onClear, onAction, busy }) {
  const { t, locale } = useLocale()
  const reduce = useReducedMotion()
  const count = items.length
  const mixed = t("approvals.bulk.mixed")
  const button = (action, tone) => {
    const ok = canAll(items, action)
    return (
      <ActionButton
        tone={tone}
        size="toolbar"
        disabled={!ok || busy}
        title={ok ? undefined : mixed}
        onClick={() => onAction(action)}
        className={action === "Reject" ? "ap-reject" : undefined}
      >
        <HugeiconsIcon icon={ACTION_ICON[action]} aria-hidden="true" strokeWidth={2.2} />
        {t(`approvals.action.${action}`)}
      </ActionButton>
    )
  }
  return (
    <AnimatePresence>
      {count > 0 && (
        <motion.div
          key="bulk"
          role="toolbar"
          aria-label={t("approvals.bulk.label")}
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.98 }}
          transition={{ duration: 0.18, ease: EASE }}
          className="ap-bulk"
        >
          <button
            type="button"
            onClick={onClear}
            aria-label={t("approvals.bulk.clear")}
            title={t("approvals.bulk.clear")}
            className="ap-bulk-clear"
          >
            <HugeiconsIcon icon={Cancel01Icon} aria-hidden="true" strokeWidth={2.2} />
          </button>
          <span className="min-w-0 flex-1 truncate text-[0.8125rem] font-semibold tabular-nums">
            {countText(t, locale, "approvals.bulk.selected", count)}
          </span>
          {button("Reject", "soft")}
          {button("Approve", "prominent")}
        </motion.div>
      )}
    </AnimatePresence>
  )
}
