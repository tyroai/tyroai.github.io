import "@/lib/i18n/approvals"
import { useMemo } from "react"
import { Link } from "react-router-dom"
import { HugeiconsIcon } from "@hugeicons/react"
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon"
import { useLocale } from "@/hooks/useLocale"
import { headline, waitText } from "@/lib/approvals/brief"
import { approvalHref } from "@/lib/approvals/queue"
import { isolate } from "@/lib/bidi"
import { formatCount } from "@/lib/intl-cache"
import { KIND_ICON, KIND_TONE } from "../approvals/approvalKind"
import { BellSection } from "./BellSection"

// Panelde en çok bu kadar görev; fazlası başlıktaki sayıda ve "Onaylarım'da aç"ta.
const SHOWN = 3

/**
 * ONAYLARIM bölümü (bildirim paneli): onayını bekleyen işler, önem sırasıyla (süresi geçen, uzun
 * bekleyen, en eski) — Onaylarım'ın ortak listesi (`lib/approvals/store`), ek istek yok. Satır
 * Onaylarım'da o görevi açar; kişiye geri dönen talepler burada yok. Hiç iş yoksa bölüm çizilmez.
 */
export function ApprovalNotices({ items, onNavigate }) {
  const { t, locale } = useLocale()
  const now = useMemo(() => new Date(), [])
  if (!items?.length) return null

  return (
    <BellSection
      label={t("nav.approvals")}
      count={formatCount(locale, items.length)}
      action={
        <Link to="/approvals" onClick={onNavigate} className="bn-sec-link">
          {t("bell.approvals.all")}
          <HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={2} aria-hidden="true" />
        </Link>
      }
    >
      <ul className="bn-list">
        {items.slice(0, SHOWN).map((x) => {
          const wait = waitText(x, t, locale, now)
          const figure = headline(x, t, locale)
          return (
            <li key={x.id}>
              <Link to={approvalHref(x)} onClick={onNavigate} className="bn-row">
                <span
                  className="bn-lead"
                  data-kind="tile"
                  data-ap-tone={KIND_TONE[x.kind]}
                  aria-hidden="true"
                >
                  <HugeiconsIcon icon={KIND_ICON[x.kind]} strokeWidth={1.8} />
                </span>
                <span data-private="" className="bn-text">
                  <span className="bn-name">{isolate(x.originator.name || x.document)}</span>
                  <span className="bn-sub">
                    {[t(`approvals.kind.${x.kind}`), figure].filter(Boolean).join(" · ")}
                  </span>
                </span>
                <span className="bn-meta" data-tone={wait.tone}>
                  {wait.text}
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </BellSection>
  )
}
