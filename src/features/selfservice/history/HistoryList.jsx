import "@/lib/i18n/approvals"
import { useId, useState } from "react"
import { useLocale } from "@/hooks/useLocale"
import { cn } from "@/lib/utils"
import { when } from "../approvals/lib/approvalText"
import "./history.css"

/** Kapalıyken görünen adım: en yeni üçü. */
const SHOWN = 3

// Bu türlerin başlığı sözlükten; ötekilerde ERP'nin adım adı.
const TYPED = new Set([
  "Approval",
  "Rejection",
  "RequestChange",
  "Return",
  "Delegation",
  "AutomaticDelegation",
  "Reassign",
  "Denied",
  "Submission",
  "SubmitOnBehalf",
  "Resubmission",
  "Creation",
  "Completion",
  "Recalled",
  "Cancellation",
  "Fault",
])
const titleOf = (h, t) =>
  TYPED.has(h.type) ? t(`approvals.history.${h.type}`) : h.name || h.message || h.type

/**
 * İş akışı geçmişi — dikey zaman çizgisi, yeniden eskiye: ne oldu, kim, ne zaman ve yorumu (tırnak
 * içinde). Son üç adım görünür, gerisi "Daha fazla göster" ile açılır. Onaylarım'ın görev
 * penceresi ve Self Servis kaydı aynı parçayı kullanır.
 */
export function HistoryList({ history }) {
  const { t, locale } = useLocale()
  const [all, setAll] = useState(false)
  const listId = useId()
  const hidden = history.rows.length - SHOWN
  const rows = all ? history.rows : history.rows.slice(0, SHOWN)
  return (
    <section className="rw-info" aria-busy={history.status === "loading" || undefined}>
      <h3 className="rw-section">{t("approvals.detail.history")}</h3>
      {history.status === "loading" ? (
        <div aria-hidden="true" className="space-y-2 pt-1">
          <span className="ms-skeleton block h-10 rounded-xl" />
          <span className="ms-skeleton block h-10 w-4/5 rounded-xl" />
        </div>
      ) : history.status === "error" ? (
        <p className="text-[0.8125rem] text-muted-foreground">
          {t("approvals.detail.historyFailed")}
        </p>
      ) : history.rows.length === 0 ? (
        <p className="text-[0.8125rem] text-muted-foreground">
          {t("approvals.detail.historyEmpty")}
        </p>
      ) : (
        <>
          <ol id={listId} className="wh-timeline">
            {rows.map((h, i) => (
              <li key={h.id} className={cn("wh-step", i === 0 && "wh-step--now")}>
                <span aria-hidden="true" className="wh-step-dot" />
                <p className="text-[0.8125rem] font-semibold text-foreground">{titleOf(h, t)}</p>
                <p className="text-[0.75rem] text-muted-foreground">
                  {[h.user, when(h.at, locale)].filter(Boolean).join(" · ")}
                </p>
                {h.comment && (
                  <blockquote className="wh-step-quote" data-private="">
                    {h.comment}
                  </blockquote>
                )}
              </li>
            ))}
          </ol>
          {hidden > 0 && (
            <button
              type="button"
              className="wh-more"
              aria-expanded={all}
              aria-controls={listId}
              onClick={() => setAll((v) => !v)}
            >
              {all ? t("approvals.history.less") : t("approvals.history.more", { n: hidden })}
            </button>
          )}
        </>
      )}
    </section>
  )
}
