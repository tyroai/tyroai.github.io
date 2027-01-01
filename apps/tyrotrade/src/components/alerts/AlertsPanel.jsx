import { useEffect, useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"
import { HugeiconsIcon } from "@hugeicons/react"
import Alert02Icon from "@hugeicons/core-free-icons/Alert02Icon"
import CheckmarkCircle02Icon from "@hugeicons/core-free-icons/CheckmarkCircle02Icon"
import HourglassIcon from "@hugeicons/core-free-icons/HourglassIcon"
import SentIcon from "@hugeicons/core-free-icons/SentIcon"
import SquareLock02Icon from "@hugeicons/core-free-icons/SquareLock02Icon"
import TargetDollarIcon from "@hugeicons/core-free-icons/TargetDollarIcon"
import { AlertsPanelRow } from "@/components/alerts/AlertsPanelRow"
import { ownersOf, useCostCenterOwners } from "@/access/costCenterOwnersStore"
import { AlertsSummary } from "@/components/alerts/AlertsSummary"
import { alertsScale } from "@/components/alerts/alertsScale"
import { useOverspentLinks } from "@/components/alerts/useOverspentLinks"
import { fixedCostsBasePath } from "@/lib/fixedCostsLink"
import "@/components/alerts/alerts.css"
import { useAccess } from "@/hooks/useAccess"
import { canOpenRoute } from "@/access"
import { useLocale } from "@/hooks/useLocale"
import { ALERTS } from "@/lib/alertsPolicy"
import { markSeen, ownerHash, readAlertSnapshot, readSeen } from "@/lib/alertsStore"




function PanelState({ icon, tone = "muted", title, body }) {
  return (
    <div className="px-5 py-8 text-center">
      <span
        aria-hidden="true"
        className={
          tone === "warn"
            ? "mx-auto mb-2.5 grid size-9 place-items-center rounded-xl bg-warning/12 text-warning ring-1 ring-warning/20"
            : tone === "neg"
              ? "mx-auto mb-2.5 grid size-9 place-items-center rounded-xl bg-pl-neg/10 text-pl-neg ring-1 ring-pl-neg/20"
              : tone === "pos"
                ? "mx-auto mb-2.5 grid size-9 place-items-center rounded-xl bg-pl-pos/10 text-pl-pos ring-1 ring-pl-pos/20"
                : "mx-auto mb-2.5 grid size-9 place-items-center rounded-xl bg-[var(--plane-1)] text-foreground/[0.45] ring-1 ring-[var(--plane-line)]"
        }
      >
        <HugeiconsIcon icon={icon} className="size-4.5" strokeWidth={2} />
      </span>
      <p className="text-[0.8125rem] font-semibold leading-snug text-foreground">{title}</p>
      {body && (
        <p className="mx-auto mt-1 max-w-[17rem] text-[0.71875rem] leading-relaxed text-foreground/[0.55]">
          {body}
        </p>
      )}
    </div>
  )
}

export default function AlertsPanel({ identity, onClose, onSendMail }) {
  const { t, locale } = useLocale()
  const navigate = useNavigate()
  const access = useAccess()
  const owners = useCostCenterOwners()
  const [tick, force] = useState(0)

  useEffect(() => {
    const onUpdate = () => force((n) => n + 1)
    window.addEventListener("tyrotrade:alerts", onUpdate)
    window.addEventListener("storage", onUpdate)
    return () => {
      window.removeEventListener("tyrotrade:alerts", onUpdate)
      window.removeEventListener("storage", onUpdate)
    }
  }, [])

  const snap = useMemo(
    () => (ALERTS.enabled ? readAlertSnapshot(ownerHash(identity)) : null),
    [identity, tick],
  )
  const seen = useMemo(() => readSeen(), [tick])

  const eligible = canOpenRoute(access, "fixed-costs")
  const items = snap?.items ?? []
  const unread = items.filter((a) => !seen.has(a.fingerprint))
  const monthLabel = snap?.period
    ? new Intl.DateTimeFormat(locale || "tr", { month: "long", year: "numeric" }).format(
        new Date(`${snap.period}-01T00:00:00`),
      )
    : ""

  const canSendMail =
    Boolean(onSendMail) && eligible && snap?.status === "ok" && !snap?.budgetMissing && items.length > 0

  const [excluded, setExcluded] = useState(() => new Set())
  const shown = items
  const picked = shown.filter((a) => !excluded.has(a.fingerprint))
  const scale = alertsScale(items)
  const links = useOverspentLinks(items, snap?.period)
  const ownerCount = new Set(picked.flatMap((a) => ownersOf(owners, a.subject).map((o) => o.upn))).size
  const toggle = (fp) =>
    setExcluded((prev) => {
      const next = new Set(prev)
      if (next.has(fp)) next.delete(fp)
      else next.add(fp)
      return next
    })

  const goPage = () => {
    onClose?.()
    navigate("/notifications")
  }

  return (
    <div className="al contents">
      <div className="al-head shrink-0">
        <h3>{t("notif.title")}</h3>
        {items.length > 0 && <span className="al-count al-num">{items.length}</span>}
        <span className="al-sp" />
        {unread.length > 0 && (
          <button type="button" className="al-textbtn" onClick={() => markSeen(unread.map((a) => a.fingerprint))}>
            {t("notif.markAllRead")}
          </button>
        )}
        {monthLabel && <span className="al-month">{monthLabel}</span>}
      </div>

      <div className="min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain [scrollbar-width:thin] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-foreground/15">
        {
}
        {!eligible ? (
          <PanelState
            icon={SquareLock02Icon}
            title={t("alerts.empty.noAccess.title")}
            body={t("alerts.empty.noAccess.body")}
          />
        ) : !snap ? (
          <PanelState
            icon={HourglassIcon}
            title={t("alerts.empty.pending.title")}
            body={t("alerts.empty.pending.body")}
          />
        ) : snap.status === "error" ? (
          <PanelState
            icon={Alert02Icon}
            tone="neg"
            title={t("alerts.empty.error.title")}
            body={
              snap.errorKind === "permission"
                ? t("alerts.empty.error.permission")
                : t("alerts.empty.error.generic")
            }
          />
        ) : snap.budgetMissing ? (
          <PanelState
            icon={TargetDollarIcon}
            tone="warn"
            title={t("alerts.empty.noBudgetPlan.title")}
            body={t("alerts.empty.noBudgetPlan.body").replace("{month}", monthLabel)}
          />
        ) : items.length === 0 ? (
          <PanelState
            icon={CheckmarkCircle02Icon}
            tone="pos"
            title={t("alerts.empty.clear.title")}
            body={t("alerts.empty.clear.body").replace("{month}", monthLabel)}
          />
        ) : (
          <>
            { }
            <AlertsSummary
              items={items}
              at={snap?.at}
              onOpenSource={() => {
                onClose?.()
                navigate(fixedCostsBasePath(links[0]?.section))
              }}
              picked={picked.length}
              onPickAll={canSendMail ? (all) => setExcluded(all ? new Set() : new Set(items.map((a) => a.fingerprint))) : undefined}
            />
            <ul className="al-rows">
              {shown.map((a) => (
                <li key={a.fingerprint}>
                  <AlertsPanelRow
                    alert={a}
                    read={seen.has(a.fingerprint)}
                    scale={scale}
                    picked={!excluded.has(a.fingerprint)}
                    onPick={canSendMail ? () => toggle(a.fingerprint) : undefined}
                  />
                </li>
              ))}
            </ul>
            {items.length > 1 && (
              <p className="al-scale">
                <span>0</span>
                <span>{t("alerts.row.scale", { max: new Intl.NumberFormat(locale || "tr", { maximumFractionDigits: 0 }).format(scale) })}</span>
              </p>
            )}
          </>
        )}
      </div>

      <div className="al-foot shrink-0">
        <button type="button" className="al-link" onClick={goPage}>
          {t("notif.viewAll")}
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M9 6l6 6-6 6" />
          </svg>
        </button>
        <span className="al-sp" />
        {canSendMail && (
          <button
            type="button"
            className="al-primary"
            disabled={picked.length === 0}
            title={picked.length === 0 ? t("alerts.mail.pickNone") : t("alerts.mail.buttonCount", { n: picked.length })}
            onClick={() => {
              onClose?.()
              onSendMail({ items: picked, period: snap.period, at: snap.at })
            }}
          >
            <HugeiconsIcon icon={SentIcon} strokeWidth={1.8} />
            {t(ownerCount > 0 ? "alerts.mail.owners" : "alerts.mail.button")}
            <span className="n al-num">{ownerCount > 0 ? ownerCount : picked.length}</span>
          </button>
        )}
      </div>
    </div>
  )
}
