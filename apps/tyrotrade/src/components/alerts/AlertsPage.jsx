import { useEffect, useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"
import { useMsal } from "@azure/msal-react"
import { HugeiconsIcon } from "@hugeicons/react"
import Alert02Icon from "@hugeicons/core-free-icons/Alert02Icon"
import ArrowUpRight01Icon from "@hugeicons/core-free-icons/ArrowUpRight01Icon"
import CheckmarkCircle02Icon from "@hugeicons/core-free-icons/CheckmarkCircle02Icon"
import HourglassIcon from "@hugeicons/core-free-icons/HourglassIcon"
import Mail01Icon from "@hugeicons/core-free-icons/Mail01Icon"
import Notification01Icon from "@hugeicons/core-free-icons/Notification01Icon"
import SquareLock02Icon from "@hugeicons/core-free-icons/SquareLock02Icon"
import TargetDollarIcon from "@hugeicons/core-free-icons/TargetDollarIcon"
import { useLocale } from "@/hooks/useLocale"
import { useAccess } from "@/hooks/useAccess"
import { canOpenRoute } from "@/access"
import { ALERTS } from "@/lib/alertsPolicy"
import {
  ownerHash,
  readAlertSnapshot,
  readSeen,
  markSeen,
  snapshotIsStale,
  sumOverrun,
} from "@/lib/alertsStore"
import { cn } from "@/lib/utils"
import { useOverspentLinks } from "./useOverspentLinks"
import { AlertRow } from "./AlertRow"
import { formatComputedAt } from "@/lib/alertsMail"
import { AlertsMailDialog } from "./AlertsMailDialog"


function EmptyState({
  icon, tile, glyph, eyebrow, eyebrowClass, dashed,
  title, body, detail, detailLabel, locale, action,
}) {
  return (
    <div
      className={cn(
        "rounded-2xl px-5 py-10 text-center",
        dashed ? "border border-dashed border-[var(--plane-line)]" : cn("bg-[var(--plane-1)] ring-1", tile),
      )}
    >
      <span aria-hidden="true" className={cn("mx-auto grid size-10 place-items-center rounded-xl ring-1", glyph)}>
        <HugeiconsIcon icon={icon} className="size-5" strokeWidth={1.8} />
      </span>
      {eyebrow && (
        <p lang={locale} className={cn("mt-3 text-[0.625rem] font-bold uppercase tracking-[0.13em]", eyebrowClass)}>
          {eyebrow}
        </p>
      )}
      <p className={cn("text-[0.875rem] font-semibold text-foreground", eyebrow ? "mt-1" : "mt-3")}>{title}</p>
      {
}
      <p className="mx-auto mt-1 max-w-md text-[0.78125rem] leading-relaxed text-foreground/[0.78]">{body}</p>
      {action}
      {detail && (
        <details className="mt-3">
          { }
          <summary className="mx-auto inline-flex min-h-8 w-fit cursor-pointer items-center px-2 text-[0.6875rem] text-foreground/[0.55] hover:text-foreground [@media(pointer:coarse)]:min-h-9">
            {detailLabel}
          </summary>
          <p className="mx-auto mt-1 max-w-lg break-words font-mono text-[0.6875rem] text-foreground/[0.55]">{detail}</p>
        </details>
      )}
    </div>
  )
}

function Verdict({ label, locale, value, note, children }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-2 first:pt-0 last:pb-0 @[560px]/alerts:block @[560px]/alerts:px-4 @[560px]/alerts:py-0 @[560px]/alerts:first:pl-0 @[560px]/alerts:last:pr-0">
      <span
        lang={locale}
        className="text-[0.6875rem] font-semibold text-foreground/[0.55] @[560px]/alerts:block @[560px]/alerts:text-[0.625rem] @[560px]/alerts:font-bold @[560px]/alerts:uppercase @[560px]/alerts:tracking-[0.13em]"
      >
        {label}
      </span>
      <span className="min-w-0 text-right @[560px]/alerts:mt-1.5 @[560px]/alerts:block @[560px]/alerts:text-left">
        {value}
        {note && <span className="mt-1 block text-[0.65625rem] leading-[0.875rem] text-foreground/[0.45]">{note}</span>}
        {children}
      </span>
    </div>
  )
}

function Num({ value, locale, className }) {
  const text = new Intl.NumberFormat(locale || "tr", { maximumFractionDigits: 0 }).format(value)
  return <span className={cn("tabular-nums", value < 0 && "text-pl-neg", className)}>{text}</span>
}

const ACTION_CLASS =
  "mt-4 inline-flex items-center gap-1 rounded-lg bg-[var(--plane-0)] px-2.5 py-1.5 text-[0.75rem] font-medium text-brand ring-1 ring-[var(--plane-line)] transition hover:bg-[color-mix(in_oklab,var(--foreground)_4%,var(--plane-0))] [@media(pointer:coarse)]:min-h-9"

export function AlertsPage() {
  const { t, locale } = useLocale()
  const navigate = useNavigate()
  const access = useAccess()
  const { accounts } = useMsal()
  const identity = accounts?.[0]?.username ?? ""
  const [tick, force] = useState(0)
  const [nowMs] = useState(() => Date.now())

  const eligible = canOpenRoute(access, "fixed-costs")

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
  const [mailOpen, setMailOpen] = useState(false)
  const items = snap?.items ?? []
  const links = useOverspentLinks(items, snap?.period)
  const unread = items.filter((a) => !seen.has(a.fingerprint))
  const maxOverrun = items.length ? Math.max(...items.map((a) => a.overrunUsd || 0)) : 0
  const noBudgetCount = items.filter((a) => !(a.hasBudget ?? a.budgetUsd > 0)).length

  const monthLabel = snap?.period
    ? new Intl.DateTimeFormat(locale || "tr", { month: "long", year: "numeric" }).format(
        new Date(`${snap.period}-01T00:00:00`),
      )
    : ""

  const openFixedCosts = links.map((l) => (
    <button key={l.section} type="button" onClick={() => navigate(l.path)} className={ACTION_CLASS}>
      {t(l.labelKey)}
      <HugeiconsIcon icon={ArrowUpRight01Icon} className="size-3.5" strokeWidth={2.2} />
    </button>
  ))

  const showVerdict = snap?.status === "ok" && !snap?.budgetMissing && items.length > 0
  const stale = snap ? snapshotIsStale(snap, ALERTS.staleAfterMs, nowMs) : false
  const currentPeriod = (() => {
    const d = new Date(nowMs)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`
  })()
  const computedAt = formatComputedAt(snap?.at, locale)

  return (
    <div className="@container/alerts h-full w-full overflow-y-auto overflow-x-hidden">
      <div className="fc-surface mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 pb-12 pt-5 @[560px]/alerts:px-6">
        <header className="flex min-w-0 items-center gap-2.5">
          {
}
          <span
            aria-hidden="true"
            className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand/12 text-brand ring-1 ring-brand/20"
          >
            <HugeiconsIcon icon={Notification01Icon} className="size-4.5" strokeWidth={2} />
          </span>
          <span className="min-w-0">
            <h1 className="text-[1.25rem] font-semibold leading-tight tracking-[-0.015em]">{t("notif.title")}</h1>
            <p className="text-[0.78125rem] leading-snug text-foreground/[0.55]">{t("alerts.page.subtitle")}</p>
          </span>
        </header>

        {!eligible ? (
          <EmptyState
            dashed
            locale={locale}
            icon={SquareLock02Icon}
            glyph="bg-[var(--plane-1)] text-foreground/[0.45] ring-[var(--plane-line)]"
            title={t("alerts.empty.noAccess.title")}
            body={t("alerts.empty.noAccess.body")}
          />
        ) : !snap ? (
          <EmptyState
            dashed
            locale={locale}
            icon={HourglassIcon}
            glyph="bg-[var(--plane-1)] text-foreground/[0.45] ring-[var(--plane-line)]"
            title={t("alerts.empty.pending.title")}
            body={t("alerts.empty.pending.body")}
          />
        ) : snap.status === "error" ? (
          <EmptyState
            locale={locale}
            icon={Alert02Icon}
            tile="ring-pl-neg/20"
            glyph="bg-pl-neg/10 text-pl-neg ring-pl-neg/20"
            eyebrow={t("alerts.empty.error.eyebrow")}
            eyebrowClass="text-pl-neg"
            title={t("alerts.empty.error.title")}
            body={snap.errorKind === "permission" ? t("alerts.empty.error.permission") : t("alerts.empty.error.generic")}
            detail={snap.errorMessage}
            detailLabel={t("alerts.technicalDetail")}
          />
        ) : snap.budgetMissing ? (
          <EmptyState
            locale={locale}
            icon={TargetDollarIcon}
            tile="ring-warning/20"
            glyph="bg-warning/12 text-warning ring-warning/20"
            eyebrow={t("alerts.empty.noBudgetPlan.eyebrow")}
            eyebrowClass="text-warning"
            title={t("alerts.empty.noBudgetPlan.title")}
            body={t("alerts.empty.noBudgetPlan.body").replace("{month}", monthLabel)}
            action={openFixedCosts}
          />
        ) : items.length === 0 ? (
          <EmptyState
            locale={locale}
            icon={CheckmarkCircle02Icon}
            tile="ring-[var(--plane-line)]"
            glyph="bg-pl-pos/10 text-pl-pos ring-pl-pos/15"
            title={t("alerts.empty.clear.title")}
            body={t("alerts.empty.clear.body").replace("{month}", monthLabel)}
            action={openFixedCosts}
          />
        ) : (
          <>
            {showVerdict && (
              <div className="grid gap-x-4 divide-y divide-[var(--plane-line-soft)] rounded-2xl bg-brand/[0.05] px-5 py-4 ring-1 ring-brand/15 @[560px]/alerts:grid-cols-3 @[560px]/alerts:divide-x @[560px]/alerts:divide-y-0">
                {
}
                <Verdict
                  locale={locale}
                  label={t("alerts.total.label")}
                  note={t("alerts.total.note")}
                  value={
                    <Num
                      value={-sumOverrun(items)}
                      locale={locale}
                      className="text-[1.375rem] font-semibold leading-none tracking-tight"
                    />
                  }
                />
                <Verdict
                  locale={locale}
                  label={t("alerts.count.label")}
                  note={
                    noBudgetCount > 0 && noBudgetCount < items.length
                      ? t("alerts.count.split")
                          .replace("{a}", String(items.length - noBudgetCount))
                          .replace("{b}", String(noBudgetCount))
                      : null
                  }
                  value={
                    <span className="text-[1.375rem] font-bold leading-none tracking-tight tabular-nums text-foreground">
                      {items.length}
                    </span>
                  }
                />
                {
}
                <Verdict
                  locale={locale}
                  label={t("alerts.period.label")}
                  note={(stale ? t("alerts.computedAt.stale") : t("alerts.computedAt")).replace("{ts}", computedAt)}
                  value={<span className="text-[0.78125rem] font-semibold text-foreground">{monthLabel}</span>}
                >
                  {openFixedCosts}
                </Verdict>
              </div>
            )}

            {
}
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 px-0.5">
              <span className="text-[0.6875rem] text-foreground/[0.45]">
                {t("alerts.list.count").replace("{n}", String(items.length))}
                {unread.length > 0 && ` · ${t("alerts.list.new").replace("{k}", String(unread.length))}`}
                {items.length > 1 && ` · ${t("alerts.list.sort")}`}
              </span>
              <span className="flex shrink-0 items-center gap-2">
                {
}
                <button
                  type="button"
                  onClick={() => setMailOpen(true)}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[var(--plane-1)] px-2.5 py-1.5 text-[0.75rem] font-medium ring-1 ring-[var(--plane-line)] transition hover:bg-[var(--plane-2)] [@media(pointer:coarse)]:min-h-9"
                >
                  <HugeiconsIcon icon={Mail01Icon} className="size-3.5" strokeWidth={1.9} />
                  {t("alerts.mail.button")}
                </button>
                {unread.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      markSeen(unread.map((a) => a.fingerprint))
                      force((n) => n + 1)
                    }}
                    className="shrink-0 rounded-lg bg-[var(--plane-1)] px-2.5 py-1.5 text-[0.75rem] font-medium ring-1 ring-[var(--plane-line)] transition hover:bg-[var(--plane-2)] [@media(pointer:coarse)]:min-h-9"
                  >
                    {t("notif.markAllRead")}
                  </button>
                )}
              </span>
            </div>

            {
}
            {
}
            <ul className="divide-y divide-[var(--plane-line-soft)] border-y border-[var(--plane-line-soft)]">
              {items.map((a) => {
                const read = seen.has(a.fingerprint)
                return (
                  <li key={a.fingerprint}>
                    <AlertRow alert={a} read={read} scaleMax={items.length > 1 ? maxOverrun : undefined} />
                  </li>
                )
              })}
            </ul>

            {
}
            <AlertsMailDialog
              open={mailOpen}
              onClose={() => setMailOpen(false)}
              items={items}
              period={snap.period}
              at={snap.at}
            />

            {
}
            <p className="text-[0.6875rem] leading-relaxed text-foreground/[0.55]">
              {t("alerts.note.formula")}
              {" · "}
              {t("alerts.note.floor").replace(
                "{min}",
                new Intl.NumberFormat(locale || "tr").format(ALERTS.minAbsUsd),
              )}
              {items.length > 1 && ` · ${t("alerts.bar.legend")}`}
              {
}
              {snap.period !== currentPeriod &&
                ` · ${t("alerts.note.periodMismatch").replaceAll("{month}", monthLabel)}`}
            </p>
          </>
        )}

        <p className="text-[0.71875rem] leading-relaxed text-foreground/[0.45]">{t("alerts.page.scopeNote")}</p>
      </div>
    </div>
  )
}
