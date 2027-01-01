import { ownersKnown, ownersOf, useCostCenterOwners } from "@/access/costCenterOwnersStore"
import { alertCenterName } from "@/lib/fixedCostsLink"
import { useLocale } from "@/hooks/useLocale"
import { cn } from "@/lib/utils"


function Num({ value, locale, className, negClass = "text-pl-neg" }) {
  const text = new Intl.NumberFormat(locale || "tr", { maximumFractionDigits: 0 }).format(value)
  return <span className={cn("tabular-nums", value < 0 && negClass, className)}>{text}</span>
}

function Figure({ label, locale, compact, children }) {
  return (
    <span className="contents @[420px]/alertrow:flex @[420px]/alertrow:items-baseline @[420px]/alertrow:gap-1.5">
      <span
        lang={locale}
        className={cn(
          "text-[0.625rem] font-semibold uppercase leading-[0.8125rem] text-foreground/[0.55]",
          compact ? "tracking-[0.07em]" : "tracking-[0.11em]",
        )}
      >
        {label}
      </span>
      {
}
      <span className="text-right @[420px]/alertrow:text-left">{children}</span>
    </span>
  )
}

const DENSITY = {
  regular: {
    grid: "gap-y-2.5",
    name: "text-[0.90625rem]",
    owner: "mt-1 text-[0.71875rem] leading-[1.05rem]",
    head: "text-[1.1875rem]",
    sub: "text-[0.71875rem]",
    value: "text-[0.8125rem]",
    strip: "gap-y-1.5 @[420px]/alertrow:gap-y-1",
  },
  compact: {
    grid: "gap-y-1.5",
    name: "text-[0.8125rem]",
    owner: "mt-0.5 text-[0.6875rem] leading-[0.9375rem]",
    head: "text-[0.9375rem]",
    sub: "text-[0.6875rem]",
    value: "text-[0.75rem]",
    strip: "gap-y-1 @[420px]/alertrow:gap-y-0.5",
  },
}

export function AlertRow({ alert, read = false, scaleMax, compact = false, className }) {
  const d = DENSITY[compact ? "compact" : "regular"]
  const { t, locale } = useLocale()
  const hasBudget = alert.hasBudget ?? alert.budgetUsd > 0
  const planned = alert.plannedUsd ?? 0
  const pct = new Intl.NumberFormat(locale || "tr", { maximumFractionDigits: 0 })
  const monthLabel = new Intl.DateTimeFormat(locale || "tr", { month: "long", year: "numeric" })
    .format(new Date(`${alert.period}-01T00:00:00`))

  const sentence = t(hasBudget ? "alerts.overspend.title" : "alerts.nobudget.title")
    .replace("{center}", alertCenterName(alert))

  const ratio = scaleMax > 0 ? Math.min(1, (alert.overrunUsd || 0) / scaleMax) : null
  const figureInk = read ? "text-foreground/[0.78]" : "text-foreground"
  const ownerMap = useCostCenterOwners()
  const ownersUnknown = !ownersKnown(ownerMap)
  const owners = ownersOf(ownerMap, alert.subject)
  const owner = owners.length ? { name: owners.map((o) => o.name).join(", ") } : null

  return (
    <div className={cn("@container/alertrow min-w-0 px-1 py-4", className)} aria-label={sentence}>
      {
}
      <div className={cn("grid min-w-0 grid-cols-1 gap-x-6 @[420px]/alertrow:grid-cols-[1fr_auto]", d.grid)}>
        { }
        <span className="flex min-w-0 items-start gap-2 @[420px]/alertrow:col-start-1 @[420px]/alertrow:row-start-1">
          {
}
          {!read && (
            <>
              <span aria-hidden="true" className="mt-[0.4375rem] size-[0.4375rem] shrink-0 rounded-full bg-brand" />
              <span className="sr-only">{t("alerts.unread")}</span>
            </>
          )}
          {
}
          {
}
          <span className="min-w-0">
            <span
              className={cn(
                "line-clamp-2 font-semibold leading-snug tracking-[-0.012em]",
                d.name,
                read ? "text-foreground/[0.78]" : "text-foreground",
              )}
            >
              {alertCenterName(alert)}
            </span>
            {
}
            {owner ? (
              <span
                className={cn(
                  "line-clamp-1 font-medium",
                  d.owner,
                  read ? "text-foreground/[0.45]" : "text-foreground/[0.55]",
                )}
              >
                <span className="sr-only">{t("alerts.owner.label")}: </span>
                {owner.name}
              </span>
            ) : ownersUnknown ? null : (
              <span className={cn("line-clamp-1 font-medium text-warning", d.owner)}>{t("alerts.owner.none")}</span>
            )}
          </span>
        </span>

        {
}
        {
}
        <span className="flex items-baseline justify-between gap-3 @[420px]/alertrow:col-start-2 @[420px]/alertrow:row-start-1 @[420px]/alertrow:row-span-2 @[420px]/alertrow:min-w-[8rem] @[420px]/alertrow:shrink-0 @[420px]/alertrow:flex-col @[420px]/alertrow:items-end @[420px]/alertrow:justify-start @[420px]/alertrow:gap-2">
          {
}
          <Num
            value={-(alert.overrunUsd || 0)}
            locale={locale}
            className={cn("font-semibold leading-none tracking-[-0.02em]", d.head)}
          />
          {
}
          <span
            className={cn(
              "font-medium leading-none",
              d.sub,
              read ? "text-foreground/[0.45]" : "text-foreground/[0.55]",
            )}
          >
            {hasBudget
              ? t("alerts.overspend.badge").replace("{pct}", pct.format(alert.overrunPct ?? 0))
              : t("alerts.nobudget.badge")}
          </span>
        </span>

        {
}
        <div className={cn("grid grid-cols-[1fr_auto] items-baseline gap-x-3 @[420px]/alertrow:flex @[420px]/alertrow:flex-wrap @[420px]/alertrow:gap-x-4 @[420px]/alertrow:col-start-1 @[420px]/alertrow:row-start-2", d.strip)}>
          <Figure label={t("fc.pnl.col.budgetMonth")} locale={locale} compact={compact}>
            {hasBudget ? (
              <Num value={alert.budgetUsd} locale={locale} className={cn("font-semibold", d.value, figureInk)} />
            ) : (
              <span className={cn("font-semibold text-foreground/[0.55]", d.value)}>—</span>
            )}
          </Figure>
          {
}
          {planned !== 0 && (
            <Figure label={t("fc.pnl.col.projected")} locale={locale} compact={compact}>
              <Num value={planned} locale={locale} className={cn("font-semibold", d.value, figureInk)} />
            </Figure>
          )}
          <Figure label={t("fc.pnl.col.actual")} locale={locale} compact={compact}>
            <Num value={alert.actualUsd} locale={locale} className={cn("font-semibold", d.value, figureInk)} />
          </Figure>
        </div>

        {
}
        {ratio !== null && (
          <div
            role="img"
            aria-label={t("alerts.bar.aria").replace("{pct}", pct.format(ratio * 100))}
            className="relative mt-1 h-[0.1875rem] w-full overflow-hidden rounded-full bg-[var(--plane-line-soft)] @[420px]/alertrow:col-span-2 @[420px]/alertrow:row-start-3"
          >
            <span
              className={cn("absolute inset-y-0 left-0 rounded-full", read ? "bg-pl-neg/25" : "bg-pl-neg/60")}
              style={{ width: `max(2px, ${(ratio * 100).toFixed(2)}%)` }}
            />
          </div>
        )}
      </div>
      <span className="sr-only">{monthLabel}</span>
    </div>
  )
}
