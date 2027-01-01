import * as React from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import Alert02Icon from "@hugeicons/core-free-icons/Alert02Icon";
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon";
import BalanceScaleIcon from "@hugeicons/core-free-icons/BalanceScaleIcon";
import DollarCircleIcon from "@hugeicons/core-free-icons/DollarCircleIcon";
import TargetDollarIcon from "@hugeicons/core-free-icons/TargetDollarIcon";
import { GlassPanel } from "@/freight/components/glass/GlassPanel";
import { StatTile } from "@/freight/components/fixed-costs/StatTile";
import { KpiBar } from "@/freight/components/fixed-costs/KpiBar";
import { KpiGrid } from "@/freight/components/fixed-costs/KpiGrid";
import { PnlGroupTable } from "@/freight/components/fixed-costs/PnlGroupTable";
import type { GroupedColumn } from "@/freight/components/fixed-costs/groupedColumns";
import { AnimatedNumber } from "@/freight/components/dashboard/AnimatedNumber";
import {
  TONE_FORECAST,
  TONE_EXPENSE,
  TONE_PL,
  TONE_VELOCITY,
} from "@/freight/components/details/AccentIconBadge";
import type { PnlSummary } from "@/freight/lib/selectors/fixedCostsPnl";
import type { BudgetWindow } from "@/freight/lib/dataverse/budgetCosts";
import {
  formatAccountingCurrency,
  formatCompactCurrency,
  formatCurrency,
  formatNumber,
} from "@/freight/lib/format";
import { getNumberLocale } from "@/lib/numberLocale";
import { useLocale } from "@/hooks/useLocale";
import { cn } from "@/lib/utils";

const CLEAR_PILL = cn(
  "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1",
  "text-[0.65625rem] font-bold uppercase tracking-[0.06em]",
  "bg-[color-mix(in_oklab,var(--brand-via)_5%,var(--plane-0))] text-brand ring-1 ring-brand/55",
  "transition-colors hover:bg-[color-mix(in_oklab,var(--brand-via)_20%,var(--plane-0))] hover:ring-brand/70",
  "outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
  "[@media(pointer:coarse)]:min-h-8",
);

export function PnlTab({
  summary,
  window: win,
  reduceMotion,
  error,
  onRetry,
  searchActive,
  overspentOnly,
  onClearOverspentOnly,
  onOpenInActual,
  onFilterByValue,
  kpiVisible,
  columns,
  onReorder,
}: {
  summary: PnlSummary;
  window: BudgetWindow;
  reduceMotion: boolean;
  error: string | null;
  onRetry: () => void;
  searchActive: boolean;
  overspentOnly?: boolean;
  onClearOverspentOnly?: () => void;
  onOpenInActual?: (costCenter: string) => void;
  onFilterByValue?: (field: string, value: string) => void;
  kpiVisible: boolean;
  columns: readonly GroupedColumn[];
  onReorder: (fields: string[]) => void;
}) {
  const { t, locale } = useLocale();
  const { totals } = summary;

  const dateFmt = React.useMemo(
    () =>
      new Intl.DateTimeFormat(getNumberLocale(), {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      }),
    [locale],
  );

  const centerCount = summary.centers.length;

  const kpiScale = Math.max(totals.periodBudgetUsd, totals.actualUsd);

  const tiles = (
    <>
          <StatTile
            label={
              win.singleMonth ? t("fc.pnl.col.budgetMonth") : t("fc.pnl.stat.budget")
            }
            index={0}
            icon={TargetDollarIcon}
            tone={TONE_FORECAST}
            hint={t("fc.pnl.stat.budget.hint")}
            reduceMotion={reduceMotion}
            title={formatCurrency(totals.periodBudgetUsd)}
            meter={{
              fraction: kpiScale ? totals.periodBudgetUsd / kpiScale : 0,
              label: t("fc.kpi.meter.budget"),
            }}
            footer={
              totals.annualBudgetUsd ? (
                <>
                  {t("fc.budget.stat.annual.label")}{" "}
                  <span className="font-semibold tabular-nums text-foreground/[0.55]">
                    {formatCompactCurrency(totals.annualBudgetUsd)}
                  </span>
                </>
              ) : null
            }
          >
            <AnimatedNumber
              value={totals.periodBudgetUsd}
              proportional
              format={{
                style: "currency",
                currency: "USD",
                notation: "standard",
                maximumFractionDigits: 0,
              }}
            />
          </StatTile>

          <StatTile
            label={t("fc.pnl.stat.actual")}
            index={1}
            icon={DollarCircleIcon}
            tone={TONE_EXPENSE}
            hint={t("fc.pnl.stat.actual.hint")}
            reduceMotion={reduceMotion}
            title={formatCurrency(totals.actualUsd)}
            meter={{
              fraction: kpiScale ? totals.actualUsd / kpiScale : 0,
              label: t("fc.kpi.meter.actual"),
            }}
            footer={
              <>
                <span className="font-semibold tabular-nums text-foreground/[0.55]">
                  {formatNumber(summary.transactionCount)}
                </span>{" "}
                {t("fc.pnl.stat.actualNote.label")}
              </>
            }
          >
            <AnimatedNumber
              value={totals.actualUsd}
              proportional
              format={{
                style: "currency",
                currency: "USD",
                notation: "standard",
                maximumFractionDigits: 0,
              }}
            />
          </StatTile>

          <StatTile
            label={t("fc.pnl.stat.variance")}
            index={2}
            icon={BalanceScaleIcon}
            tone={TONE_PL}
            hint={t("fc.pnl.stat.variance.hint")}
            reduceMotion={reduceMotion}
            title={formatAccountingCurrency(totals.varianceUsd)}
            footer={
              totals.variancePct === null
                ? null
                :
                  t("fc.pnl.stat.variancePct").replace(
                    "{v}",
                    formatNumber(Math.round(totals.variancePct)),
                  )
            }
          >
            {
}
            <span
              className={cn(
                totals.varianceUsd < 0
                  ? "text-pl-neg"
                  : totals.varianceUsd > 0
                    ? "text-pl-pos"
                    : undefined,
              )}
            >
              {formatAccountingCurrency(totals.varianceUsd)}
            </span>
          </StatTile>

          <StatTile
            label={t("fc.pnl.stat.overspend")}
            index={3}
            icon={Alert02Icon}
            tone={TONE_VELOCITY}
            hint={t("fc.pnl.stat.overspend.hint")}
            reduceMotion={reduceMotion}
            title={`${formatNumber(summary.overspendCount)} / ${formatNumber(centerCount)}`}
            footer={
              summary.topOverspend
                ? t("fc.pnl.stat.topOverspend").replace("{name}", summary.topOverspend)
                : null
            }
          >
            <AnimatedNumber value={summary.overspendCount} preset="count" proportional />
            <span className="ml-1 text-[0.875rem] font-semibold text-foreground/[0.45]">
              / {formatNumber(centerCount)}
            </span>
          </StatTile>
    </>
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 max-md:flex-none">
      {
}
      <KpiBar
        label={t("fc.pnl.stat.variance")}
        value={formatAccountingCurrency(totals.varianceUsd)}
        valueClass={
          totals.varianceUsd < 0 ? "text-pl-neg" : totals.varianceUsd > 0 ? "text-pl-pos" : undefined
        }
        moreCount={3}
      >
        {tiles}
      </KpiBar>

      {kpiVisible && <KpiGrid>{tiles}</KpiGrid>}

      <GlassPanel
        tone="default"
        className="fc-surface @container/pnl glass-2xl flex min-h-0 flex-1 flex-col overflow-hidden rounded-b-none max-md:flex-none max-md:overflow-visible"
      >
        {error ? (
          <div className="flex items-center gap-2 border-b border-foreground/[0.06] px-3.5 py-2 text-[0.75rem] text-destructive">
            <HugeiconsIcon icon={Alert02Icon} size={15} strokeWidth={2} className="shrink-0" />
            <span className="min-w-0 break-words">
              {t("fc.error")} {error}
            </span>
            <button
              type="button"
              onClick={onRetry}
              className="ml-auto h-7 shrink-0 rounded-full border border-destructive/30 px-3 text-[0.75rem] font-medium transition-colors hover:bg-destructive/10"
            >
              {t("fc.retry")}
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 border-b border-foreground/[0.06] px-3.5 py-2 text-[0.75rem] text-muted-foreground">
            <span>
              {t("fc.pnl.window")
                .replace("{from}", dateFmt.format(new Date(`${win.from}T00:00:00`)))
                .replace("{to}", dateFmt.format(new Date(`${win.to}T00:00:00`)))}
            </span>
            {
}
            {searchActive && <span className="opacity-70">· {t("fc.pnl.searchNote")}</span>}
            {
}
            {overspentOnly && <span className="opacity-70">· {t("fc.pnl.overspentOnly")}</span>}
            {summary.budgetMissing && (
              <span className="text-pl-neg">· {t("fc.pnl.budgetMissing")}</span>
            )}

            {
}
            {overspentOnly && onClearOverspentOnly && (
              <button
                type="button"
                lang={locale}
                onClick={onClearOverspentOnly}
                className={cn("ml-auto", CLEAR_PILL)}
              >
                <HugeiconsIcon icon={Cancel01Icon} size={11} strokeWidth={2.6} aria-hidden />
                {t("fc.pnl.overspentOnly.clear")}
              </button>
            )}
          </div>
        )}
        {
}
        {overspentOnly && !error && summary.centers.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 py-14 text-center">
            <p className="text-[0.8125rem] text-muted-foreground">{t("fc.pnl.overspentEmpty")}</p>
            {onClearOverspentOnly && (
              <button type="button" lang={locale} onClick={onClearOverspentOnly} className={CLEAR_PILL}>
                {t("fc.pnl.overspentEmpty.showAll")}
              </button>
            )}
          </div>
        ) : (
          <PnlGroupTable
            summary={summary}
            singleMonth={win.singleMonth}
            searchActive={searchActive}
            emptyText={t("fc.pnl.empty")}
            onOpenInActual={onOpenInActual}
            onFilterByValue={onFilterByValue}
            columns={columns}
            onReorder={onReorder}
          />
        )}
      </GlassPanel>
    </div>
  );
}
