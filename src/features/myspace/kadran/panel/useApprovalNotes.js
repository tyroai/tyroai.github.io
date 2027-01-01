import "@/lib/i18n/approvals"
import { useMemo } from "react"
import Tick02Icon from "@hugeicons/core-free-icons/Tick02Icon"
import { useApprovalsList } from "@/hooks/useApprovalsCount"
import { useLocale } from "@/hooks/useLocale"
import { headline, waitText } from "@/lib/approvals/brief"
import { approvalHref, canQuickApprove, pendingFirst } from "@/lib/approvals/queue"
import { isGone } from "@/lib/approvals/closed"
import { quickApprove } from "@/lib/approvals/quick"
import { getDateTimeFormat, pluralKey } from "@/lib/intl-cache"
import { notify } from "@/lib/notify"

// Notlarda en çok bu kadar talep; fazlası tek "Onaylarım'da +N daha" notunda.
const SHOWN = 2
const DAY = { day: "numeric", month: "short" }

/**
 * Onayını bekleyen talepler TYRO'nun notlarında (Özet'in "N notu", Akış'ın notları): önem
 * sırasıyla (süresi geçen, uzun bekleyen, en eski), Onaylarım'ın ortak listesinden — ek istek yok.
 * Üstüne gelince ayrıntı; Onayla önce sorar ve kişinin kendi kimliğiyle ERP'ye gider, Aç
 * Onaylarım'da o talebi açar (reddetme gerekçe ister, o yüzden yalnız orada).
 */
export function useApprovalNotes() {
  const { t, locale } = useLocale()
  const list = useApprovalsList()
  return useMemo(() => {
    if (!list.allowed || !list.items?.length) return []
    const now = new Date()
    const pending = pendingFirst(list.items, now)
    if (!pending.length) return []
    const day = getDateTimeFormat(locale, DAY)

    const approve = async (x, who) => {
      try {
        await quickApprove(x)
        notify.success(t("approvals.done.Approve"), { description: who })
      } catch (e) {
        notify.error(t(pluralKey("approvals.failed", locale, 1), { n: 1 }), {
          description: isGone(e)
            ? t("approvals.closed.body")
            : (e instanceof Error && e.message) || t("approvals.failedReason"),
        })
      }
    }

    const notes = pending.slice(0, SHOWN).map((x) => {
      const who = x.originator.name || x.document
      const kind = t(`approvals.kind.${x.kind}`)
      const figure = headline(x, t, locale)
      const wait = waitText(x, t, locale, now)
      const what = [kind, figure].filter(Boolean).join(" · ")
      return {
        id: `ap:${x.id}`,
        kind: "accent",
        // Ad başlıkta; tür, tutar ve bekleme alt satırda — dar ekranda ad kısalsa da ne olduğu okunur.
        title: who,
        meta: [what, wait.text].filter(Boolean).join(" · "),
        ids: [],
        detail: {
          title: x.subject || x.document,
          lines: [
            // Belge satırı konuyu tekrarlıyorsa (konu belgeyle başlar) yalnız şirket kalır.
            [x.subject?.startsWith(x.document) ? "" : x.document, x.company]
              .filter(Boolean)
              .join(" · "),
            x.step,
            x.assigned && t("kadran.note.approvalSince", { date: day.format(x.assigned) }),
          ].filter(Boolean),
        },
        acts: [
          canQuickApprove(x) && {
            label: t("approvals.action.Approve"),
            busyLabel: t("approvals.doing.Approve"),
            icon: Tick02Icon,
            confirm: {
              title: t("kadran.confirm.approve.title"),
              desc: t("kadran.confirm.approve.desc", { who, what }),
              ok: t("approvals.action.Approve"),
            },
            run: () => approve(x, who),
          },
          { label: t("kadran.act.open"), to: approvalHref(x) },
        ].filter(Boolean),
      }
    })
    if (pending.length > SHOWN) {
      notes.push({
        id: "ap:more",
        kind: "accent",
        title: t("kadran.note.approvalsMore", { n: pending.length - SHOWN }),
        meta: t("nav.approvals"),
        ids: [],
        acts: [{ label: t("kadran.act.open"), to: "/approvals" }],
      })
    }
    return notes
  }, [list.allowed, list.items, t, locale])
}
