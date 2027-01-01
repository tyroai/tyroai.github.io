import { useMemo } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import QuoteDownIcon from "@hugeicons/core-free-icons/QuoteDownIcon"
import { RecordHeader, RecordOwner } from "@/components/record-window/RecordHeader"
import { RecordHero } from "@/components/record-window/RecordHero"
import { RecordInfoList } from "@/components/record-window/RecordInfoList"
import { useLocale } from "@/hooks/useLocale"
import { usePeoplePhotos } from "@/hooks/usePeoplePhotos"
import { CopyNumber } from "../detail/CopyNumber"
import { day, money, range } from "../kinds"
import { WaitPill } from "./ApprovalRow"
import { HistoryList } from "../history/HistoryList"
import { KIND_ICON } from "./kindLook"
import { headline, waitText, when } from "./lib/approvalText"
import { decisionOf } from "@/lib/approvals/closed"

const date = (v) => (v ? new Date(v) : null)

/** Kaydın tek sayısı (Self Servis penceresinin kartı): tutar ya da gün; rol talebinde rolün adı. */
function Figure({ item }) {
  const { t, locale } = useLocale()
  const s = item.summary
  if (!s) return null
  if (item.kind === "role")
    return <RecordHero title={t("approvals.fact.role")} sub={s.role} tone="brand" />
  const value = headline(item, t, locale)
  if (!value) return null
  const sub =
    item.kind === "leave"
      ? [s.leaveType, range(date(s.start), date(s.end), locale)].filter(Boolean).join(" · ")
      : (s.purpose ?? null)
  return (
    <RecordHero
      title={t(`approvals.fact.figure.${item.kind === "leave" ? "days" : "amount"}`)}
      sub={sub}
      value={value}
      tone="brand"
      personal
    />
  )
}

/** Liste eskiyken açılan görev: başka bir onaycı işlemiş. Ne olduğu ve kimin yaptığı söylenir. */
function ClosedNote({ history }) {
  const { t, locale } = useLocale()
  const by = decisionOf(history.rows)
  return (
    <div className="ap-closed" role="status">
      <p className="text-[0.875rem] font-semibold text-foreground">{t("approvals.closed.title")}</p>
      <p className="text-[0.8125rem] text-muted-foreground">
        {by
          ? [t(`approvals.history.${by.type}`), by.user, when(by.at, locale)]
              .filter(Boolean)
              .join(" · ")
          : t("approvals.closed.body")}
      </p>
    </div>
  )
}

/**
 * Görevin ayrıntısı — Self Servis kayıt penceresinin dili: başlık (belge, numara, kim ne zaman
 * gönderdi, bekleme hapı), varsa talimat, kaydın tek sayısı, masrafta kalemler, görev bilgileri ve
 * iş akışı geçmişi.
 */
export function ApprovalDetail({ item, history }) {
  const { t, locale } = useLocale()
  const now = useMemo(() => new Date(), [item.id]) // eslint-disable-line react-hooks/exhaustive-deps
  const photos = usePeoplePhotos([item.originator.email])
  const wait = waitText(item, t, locale, now)
  const lines = item.summary?.lines ?? []
  const facts = [
    { key: "step", label: t("approvals.fact.step"), value: item.step },
    { key: "assigned", label: t("approvals.fact.assigned"), value: when(item.assigned, locale) },
    item.due && { key: "due", label: t("approvals.fact.due"), value: when(item.due, locale) },
    item.company && {
      key: "company",
      label: t("approvals.fact.company"),
      value: item.company.toUpperCase(),
    },
    { key: "instance", label: t("approvals.fact.instance"), value: item.instance },
  ].filter(Boolean)
  return (
    <>
      <RecordHeader
        icon={KIND_ICON[item.kind]}
        tone="brand"
        title={item.document}
        sub={t(`approvals.kindLong.${item.kind}`)}
        tags={
          <>
            <WaitPill wait={wait} />
            {item.documentId && <CopyNumber value={item.documentId} />}
          </>
        }
        personal
      >
        <RecordOwner
          name={item.originator.name}
          photo={photos.get(item.originator.email) ?? null}
          role={t("approvals.detail.originator")}
        />
      </RecordHeader>
      {history.closed && <ClosedNote history={history} />}
      {item.instruction && (
        <aside className="ap-instruction">
          <HugeiconsIcon icon={QuoteDownIcon} aria-hidden="true" strokeWidth={1.8} />
          <div className="min-w-0">
            <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
              {t("approvals.detail.instruction")}
            </p>
            <p className="text-[0.875rem] text-foreground">{item.instruction}</p>
          </div>
        </aside>
      )}
      <Figure item={item} />
      {lines.length > 0 && (
        <RecordInfoList
          title={t("approvals.detail.lines")}
          personal
          rows={lines.map((l, i) => ({
            key: `${i}`,
            label: l.category,
            value: money(l.amount, l.currency, locale),
            caption: l.date ? day(new Date(l.date), locale) : undefined,
          }))}
        />
      )}
      <RecordInfoList title={t("approvals.detail.task")} rows={facts} />
      <HistoryList key={item.id} history={history} />
    </>
  )
}
