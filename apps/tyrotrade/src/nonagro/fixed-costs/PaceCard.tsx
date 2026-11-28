import { formatCompactCurrency, formatCurrency, formatNumber } from "@/freight/lib/format";
import { hasPeriodBudget, type PnlSummary } from "@/freight/lib/selectors/fixedCostsPnl";
import type { BudgetWindow } from "@/freight/lib/dataverse/budgetCosts";
import { paceOf } from "./model";
import { UsageBar } from "./parts";
import { useEfcLocale } from "./strings";

/**
 * Tempo şeridi: bütçeden ne kaldığı tek rakam, altında gerçekleşen ve planlananın bütçedeki payı
 * ile "bugün" işareti. Rakamların hepsi seçiciden gelir; burada yalnız oran çizilir.
 */
export function PaceCard({ summary, win, todayIso }: { summary: PnlSummary; win: BudgetWindow; todayIso: string }) {
  const { t } = useEfcLocale();
  const { totals } = summary;
  const budgeted = hasPeriodBudget(totals.periodBudgetUsd);
  const over = totals.varianceUsd < 0;
  const pace = paceOf(totals, win.from, win.to, todayIso);
  const span = win.singleMonth ? "Month" : "Period";
  const pctText = (v: number) => t("efc.pct", { v: formatNumber(Math.round(v)) });
  const edge = pace.elapsed === null ? undefined : pace.elapsed < 14 ? "start" : pace.elapsed > 86 ? "end" : undefined;

  return (
    <section className="efc-card efc-pace">
      <div>
        <div className="efc-subline">
          {budgeted ? t(`efc.pace.${over ? "over" : "left"}${span}`) : t("fc.pnl.stat.actual")}
        </div>
        <div
          className="efc-big efc-num"
          data-bad={(budgeted && over) || undefined}
          data-good={(budgeted && !over) || undefined}
        >
          {formatCurrency(budgeted ? Math.abs(totals.varianceUsd) : totals.actualUsd)}{" "}
          <small>
            {budgeted ? t("efc.pace.of", { budget: formatCurrency(totals.periodBudgetUsd) }) : t("fc.pnl.budgetMissing")}
          </small>
        </div>
        <div className="efc-track">
          <UsageBar amounts={totals} scale={totals.actualUsd + totals.projectedUsd} />
          {budgeted && pace.elapsed !== null && (
            <i className="efc-today" data-edge={edge} style={{ left: `${pace.elapsed}%` }}>
              <span>{t(`efc.pace.today${span}`, { pct: pctText(pace.elapsed) })}</span>
            </i>
          )}
        </div>
        <div className="efc-legend" data-usage="">
          <span>
            <i data-k={over ? "over" : "actual"} />
            {t("efc.legend.actual")} <b className="efc-num">{formatCurrency(totals.actualUsd)}</b>
          </span>
          <span>
            <i data-k="projected" />
            {t("efc.legend.projected")} <b className="efc-num">{formatCurrency(totals.projectedUsd)}</b>
          </span>
          {budgeted && (
            <span>
              {!over && <i data-k="left" />}
              {t(over ? "efc.legend.over" : "efc.legend.left")}{" "}
              <b className="efc-num">{formatCurrency(Math.abs(totals.varianceUsd))}</b>
            </span>
          )}
        </div>
      </div>
      <dl className="efc-mini">
        <div>
          <dt className="efc-k">{t("efc.mini.overspend")}</dt>
          <dd className="efc-v efc-num">
            {formatNumber(summary.overspendCount)} <small>{t("efc.mini.of", { n: formatNumber(summary.centers.length) })}</small>
          </dd>
        </div>
        <div>
          <dt className="efc-k">{t("efc.mini.tx")}</dt>
          <dd className="efc-v efc-num">{formatNumber(summary.transactionCount)}</dd>
        </div>
        <div>
          <dt className="efc-k">{t("efc.mini.annual")}</dt>
          <dd className="efc-v efc-num">{totals.annualBudgetUsd ? formatCompactCurrency(totals.annualBudgetUsd) : "—"}</dd>
        </div>
        <div>
          <dt className="efc-k">{t("efc.mini.pace")}</dt>
          <dd className="efc-v efc-num">{budgeted ? pctText((totals.actualUsd / totals.periodBudgetUsd) * 100) : "—"}</dd>
          {budgeted && (
            <dd className="efc-k">
              {pace.elapsed === null ? t("efc.mini.paceUsed") : t(`efc.mini.pace${span}`, { pct: pctText(pace.elapsed) })}
            </dd>
          )}
        </div>
      </dl>
    </section>
  );
}
