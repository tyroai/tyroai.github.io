import { ownersKnown, ownersOf, useCostCenterOwners } from "@/access/costCenterOwnersStore"
import { alertCenterName } from "@/lib/fixedCostsLink"
import { PickBox } from "@/components/alerts/AlertsSummary"
import { useLocale } from "@/hooks/useLocale"

const initials = (name) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w.charAt(0).toLocaleUpperCase("tr"))
    .join("")

/**
 * Bildirim panelinin satırı: ad ve aşım, sorumlu ve etiket, altında çubuk ve rakamlar. Çubukta gri
 * kısım bütçe, siyah çizgi bütçenin bittiği yer, kırmızı kısım aşım; bütçesi olmayan merkezde zemin
 * taralıdır. `scale` listedeki en büyük tutardır: bütün çubuklar aynı ölçekte durur.
 * Rakamlar uyarının kendi alanlarıdır (`overrunUsd`, `budgetUsd`, `plannedUsd`, `actualUsd`); hesap yok.
 * `onPick` verilirse satır bir `<label>`dir ve başında postaya ekleme kutusu durur.
 */
export function AlertsPanelRow({ alert, read, scale, picked, onPick }) {
  const { t, locale } = useLocale()
  const num = new Intl.NumberFormat(locale || "tr", { maximumFractionDigits: 0 })
  const usd = new Intl.NumberFormat(locale || "tr", { style: "currency", currency: "USD", maximumFractionDigits: 0 })
  const hasBudget = alert.hasBudget ?? alert.budgetUsd > 0
  const planned = alert.plannedUsd ?? 0
  const ownerMap = useCostCenterOwners()
  const owners = ownersOf(ownerMap, alert.subject)
  const pct = (v) => Math.max(0, Math.min(100, scale > 0 ? (v / scale) * 100 : 0))
  const budgetAt = hasBudget ? pct(alert.budgetUsd) : 0
  const Tag = onPick ? "label" : "div"
  return (
    <Tag
      className="al-row"
      data-read={read ? "" : undefined}
      data-plain={onPick ? undefined : ""}
      aria-label={onPick ? undefined : t(hasBudget ? "alerts.overspend.title" : "alerts.nobudget.title", { center: alert.subject })}
    >
      {onPick && <PickBox checked={picked} onChange={onPick} label={t("alerts.mail.pick", { center: alert.subject })} />}
      <div className="al-name">
        {!read && (
          <>
            <i className="al-dot" aria-hidden="true" />
            <span className="sr-only">{t("alerts.unread")}</span>
          </>
        )}
        <span>{alertCenterName(alert)}</span>
      </div>
      <div className="al-over al-num">{usd.format(alert.overrunUsd || 0)}</div>
      {!ownersKnown(ownerMap) ? (
        <div className="al-who" data-wait="" aria-hidden="true" />
      ) : owners.length > 0 ? (
        <div className="al-who">
          <span className="al-av" aria-hidden="true">{initials(owners[0].name)}</span>
          <span className="sr-only">{t("alerts.owner.label")}: </span>
          <span>{owners.map((o) => o.name).join(", ")}</span>
        </div>
      ) : (
        <div className="al-who" data-none="">{t("alerts.owner.none")}</div>
      )}
      <span className="al-tag al-num" data-k={hasBudget ? "pct" : "nob"}>
        {hasBudget ? t("alerts.row.overPct", { pct: num.format(alert.overrunPct ?? 0) }) : t("alerts.row.noBudget")}
      </span>
      <div className="al-meter">
        <div className="al-bar" data-none={hasBudget ? undefined : ""} data-budget={hasBudget ? "" : undefined} aria-hidden="true">
          {hasBudget && <i style={{ width: `${budgetAt}%` }} />}
          <i data-ov="" style={{ left: `${budgetAt}%`, width: `max(2px, ${Math.max(0, pct(alert.actualUsd) - budgetAt)}%)` }} />
          {hasBudget && <u style={{ left: `${budgetAt}%` }} />}
        </div>
        <div className="al-fig">
          {hasBudget && (
            <>
              {t("alerts.row.budget")} <b className="al-num">{num.format(alert.budgetUsd)}</b>
              {" · "}
            </>
          )}
          {planned !== 0 && (
            <>
              {t("alerts.row.planned")} <b className="al-num">{num.format(planned)}</b>
              {" · "}
            </>
          )}
          {t("alerts.row.actual")} <b className="al-num">{num.format(alert.actualUsd)}</b>
        </div>
      </div>
    </Tag>
  )
}
