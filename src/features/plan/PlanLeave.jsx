import { useNavigate } from "react-router-dom"
import { HugeiconsIcon } from "@hugeicons/react"
import Sun03Icon from "@hugeicons/core-free-icons/Sun03Icon"
import { ActionButton } from "@/components/common/ActionButton"
import { useLocale } from "@/hooks/useLocale"
import { dayLong, dayShort } from "./lib/planText"
import "./planLeave.css"

const dayOf = (key) => new Date(`${key}T00:00:00`)

/** İzin kaydının kısa anlatımı: "1 Ara – 5 Ara · 5 gün" ya da yarım günde saat aralığı. */
function leaveSpan(row, t, locale) {
  const { firstKey, lastKey, leave, clock } = row
  const dates =
    firstKey === lastKey
      ? dayShort(dayOf(firstKey), locale)
      : `${dayShort(dayOf(firstKey), locale)} – ${dayShort(dayOf(lastKey), locale)}`
  const length = clock
    ? clock
    : leave.days > 0
      ? t("plan.leave.days", { n: leave.days })
      : leave.hours > 0
        ? t("selfService.hours", { n: leave.hours })
        : null
  return [dates, length].filter(Boolean).join(" · ")
}

/**
 * Listede kendi iznim (Self Servis kaydı): tür, tarih aralığı, süre ve durum. Onaydaki kesik
 * kenarlı. Basınca yalnız bilgi kartı açılır; izin talebi Planlama'da açılmaz.
 */
export function LeaveRow({ item, onOpen }) {
  const { t, locale } = useLocale()
  const title = item.title || t("plan.leave.fallback")
  const meta = [leaveSpan(item, t, locale), item.leave.statusName].filter(Boolean).join(" · ")
  return (
    <li className="pl-row" data-kind="leave" data-pending={item.pending ? "" : undefined}>
      <span className="pl-time pl-time-soft">{item.clock ?? t("plan.item.allDay")}</span>
      <div className="pl-card" data-private="">
        <button
          type="button"
          className="pl-open"
          onClick={() => onOpen(item)}
          aria-label={t("plan.detail.open", { title })}
        >
          <span className="pl-ico" aria-hidden="true">
            <HugeiconsIcon icon={Sun03Icon} />
          </span>
          <span className="pl-text">
            <span className="pl-title">{title}</span>
            <span className="pl-meta">{meta}</span>
          </span>
        </button>
      </div>
    </li>
  )
}

/** İzin kaydının bilgi kartı (pencere ya da alt çekmece gövdesi). */
export function LeaveDetail({ row, onClose }) {
  const { t, locale } = useLocale()
  const navigate = useNavigate()
  const { leave, firstKey, lastKey } = row
  const dates =
    firstKey === lastKey
      ? dayLong(dayOf(firstKey), locale)
      : `${dayLong(dayOf(firstKey), locale)} – ${dayLong(dayOf(lastKey), locale)}`
  const length = row.clock
    ? null
    : leave.days > 0
      ? t("plan.leave.days", { n: leave.days })
      : leave.hours > 0
        ? t("selfService.hours", { n: leave.hours })
        : null
  const rows = [
    [t("plan.leave.dates"), dates],
    row.clock ? [t("plan.leave.time"), row.clock] : null,
    length ? [t("plan.leave.length"), length] : null,
    leave.statusName ? [t("plan.leave.status"), leave.statusName] : null,
  ].filter(Boolean)
  return (
    <div className="pd" data-private="">
      <p className="pd-kind">{t("plan.leave.kind")}</p>
      <h3 className="pd-title">{row.title || t("plan.leave.fallback")}</h3>
      <dl className="pd-rows">
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <div className="pd-acts">
        <ActionButton
          tone="plain"
          onClick={() => {
            onClose()
            navigate(`/self-service?tab=leave&ref=${encodeURIComponent(leave.id)}`)
          }}
        >
          {t("plan.leave.open")}
        </ActionButton>
      </div>
    </div>
  )
}
