import * as React from "react";
import { formatCurrency } from "@/freight/lib/format";
import { hasPeriodBudget, type PnlSummary } from "@/freight/lib/selectors/fixedCostsPnl";
import type { BudgetWindow } from "@/freight/lib/dataverse/budgetCosts";
import { CenterPane } from "./CenterPane";
import { barScale, statusOf } from "./model";
import { UsageBar } from "./parts";
import { useEfcLocale } from "./strings";

/**
 * Liste ve ayrıntı: solda dönem özeti, arama ve merkezler; sağda seçilen merkez. Seçim merkezin
 * kanonik adıyla tutulur; süzgeç seçili merkezi listeden düşürürse ilk merkez gösterilir.
 */
export function Split({
  summary,
  win,
  todayIso,
  search,
  emptyText,
  onOpenInActual,
}: {
  summary: PnlSummary;
  win: BudgetWindow;
  todayIso: string;
  search: React.ReactNode;
  emptyText: string;
  onOpenInActual?: (costCenter: string) => void;
}) {
  const { t } = useEfcLocale();
  const [picked, setPicked] = React.useState<string | null>(null);
  const { totals, centers } = summary;
  const scale = barScale(summary);
  const current = centers.find((c) => c.key === picked) ?? centers[0];
  const budgeted = hasPeriodBudget(totals.periodBudgetUsd);
  const over = totals.varianceUsd < 0;

  return (
    <div className="efc-split">
      <div>
        <div className="efc-ctotal">
          <div className="efc-subline">{budgeted ? t(over ? "efc.c.overBy" : "efc.c.left") : t("fc.pnl.stat.actual")}</div>
          <div className={`efc-v efc-num ${budgeted ? (over ? "efc-neg" : "efc-pos") : ""}`}>
            {formatCurrency(budgeted ? Math.abs(totals.varianceUsd) : totals.actualUsd)}
          </div>
          <UsageBar amounts={totals} scale={totals.actualUsd + totals.projectedUsd} />
          <div className="efc-subline efc-num">
            {t("efc.c.summary", {
              actual: formatCurrency(totals.actualUsd),
              projected: formatCurrency(totals.projectedUsd),
              budget: formatCurrency(totals.periodBudgetUsd),
            })}
          </div>
        </div>
        <div className="efc-csearch">{search}</div>
        <div className="efc-list" role="group" aria-label={t("efc.c.centers")}>
          {centers.map((c) => {
            const status = statusOf(c, c.hasActual);
            const tone = status === "idle" ? "efc-mut" : c.varianceUsd < 0 ? "efc-neg" : "efc-pos";
            return (
              <button
                key={c.key}
                type="button"
                className="efc-item"
                aria-pressed={c.key === current?.key}
                onClick={() => setPicked(c.key)}
              >
                <span className="efc-item-t">
                  <b title={c.costCenter}>{c.costCenter}</b>
                  <span className={`efc-num ${tone}`}>
                    {status === "idle" ? "—" : `${c.varianceUsd < 0 ? "−" : ""}${formatCurrency(Math.abs(c.varianceUsd))}`}
                  </span>
                </span>
                <UsageBar amounts={c} scale={scale} />
                <small className="efc-num">
                  {status === "idle"
                    ? t("efc.status.idle")
                    : c.hasBudget
                      ? t("efc.c.itemOf", { actual: formatCurrency(c.actualUsd), budget: formatCurrency(c.periodBudgetUsd) })
                      : t("efc.c.itemNoBudget", { actual: formatCurrency(c.actualUsd) })}
                </small>
              </button>
            );
          })}
        </div>
      </div>
      <div className="efc-card efc-pane">
        {current ? (
          <CenterPane
            key={current.key}
            center={current}
            win={win}
            todayIso={todayIso}
            scale={scale}
            onOpenInActual={onOpenInActual}
          />
        ) : (
          <div className="efc-empty">{emptyText}</div>
        )}
      </div>
    </div>
  );
}
