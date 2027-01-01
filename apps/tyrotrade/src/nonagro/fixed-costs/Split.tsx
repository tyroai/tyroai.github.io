import * as React from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon";
import { formatCurrency } from "@/freight/lib/format";
import { hasPeriodBudget, type PnlAmounts, type PnlCenterNode, type PnlSummary } from "@/freight/lib/selectors/fixedCostsPnl";
import type { BudgetWindow } from "@/freight/lib/dataverse/budgetCosts";
import { CenterPane } from "./CenterPane";
import { barScale, statusOf } from "./model";
import { UsageBar } from "./parts";
import { useEfcLocale } from "./strings";
import { groupPnlCenters } from "./tree";
import { useGroupToggles } from "./useGroupToggles";
import { useGroupSection } from "../useSectionAccess";

export function Split({
  summary,
  win,
  todayIso,
  search,
  emptyText,
  searchActive,
  onOpenInActual,
  onFilterByValue,
}: {
  summary: PnlSummary;
  win: BudgetWindow;
  todayIso: string;
  search: React.ReactNode;
  emptyText: string;
  searchActive: boolean;
  onOpenInActual?: (costCenter: string) => void;
  onFilterByValue?: (field: string, value: string) => void;
}) {
  const { t } = useEfcLocale();
  const [picked, setPicked] = React.useState<string | null>(null);
  const [groupOpen, toggleGroup] = useGroupToggles(searchActive);
  const { totals, centers } = summary;
  const section = useGroupSection();
  const nodes = React.useMemo(() => groupPnlCenters(centers, section), [centers, section]);
  const scale = barScale(summary);
  const current = centers.find((c) => c.key === picked) ?? centers[0];
  const budgeted = hasPeriodBudget(totals.periodBudgetUsd);
  const over = totals.varianceUsd < 0;

  const figures = (a: PnlAmounts, hasActual: boolean, hasBudget: boolean) => {
    const status = statusOf(a, hasActual);
    const tone = status === "idle" ? "efc-mut" : a.varianceUsd < 0 ? "efc-neg" : "efc-pos";
    return {
      value: (
        <span className={`efc-num ${tone}`}>
          {status === "idle" ? "—" : `${a.varianceUsd < 0 ? "−" : ""}${formatCurrency(Math.abs(a.varianceUsd))}`}
        </span>
      ),
      sub:
        status === "idle"
          ? t("efc.status.idle")
          : hasBudget
            ? t("efc.c.itemOf", { actual: formatCurrency(a.actualUsd), budget: formatCurrency(a.periodBudgetUsd) })
            : t("efc.c.itemNoBudget", { actual: formatCurrency(a.actualUsd) }),
    };
  };

  const item = (c: PnlCenterNode, inGroup = false) => {
    const f = figures(c, c.hasActual, c.hasBudget);
    return (
      <button
        key={c.key}
        type="button"
        className="efc-item"
        data-in={inGroup ? "" : undefined}
        aria-pressed={c.key === current?.key}
        onClick={() => setPicked(c.key)}
      >
        <span className="efc-item-t">
          <b title={c.costCenter}>{c.costCenter}</b>
          {f.value}
        </span>
        <UsageBar amounts={c} scale={scale} />
        <small className="efc-num">{f.sub}</small>
      </button>
    );
  };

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
          {nodes.map((n) => {
            if (n.kind === "item") return item(n.item);
            const gOpen = groupOpen(n.name);
            const f = figures(n.totals, n.totals.hasActual, n.totals.hasBudget);
            return (
              <React.Fragment key={`g:${n.name}`}>
                <button type="button" className="efc-item" data-l="group" aria-expanded={gOpen} onClick={() => toggleGroup(n.name)}>
                  <span className="efc-item-t">
                    <span className="efc-chev">
                      <HugeiconsIcon icon={ArrowRight01Icon} size={14} strokeWidth={2} />
                    </span>
                    <b title={n.name}>{n.name}</b>
                    {f.value}
                  </span>
                  <UsageBar amounts={n.totals} scale={scale} />
                  <small className="efc-num">
                    {t(n.items.length === 1 ? "fc.budget.group.centersOne" : "fc.budget.group.centers", { n: n.items.length })}
                    {" · "}
                    {f.sub}
                  </small>
                </button>
                {gOpen && n.items.map((c) => item(c, true))}
              </React.Fragment>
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
            onFilterByValue={onFilterByValue}
          />
        ) : (
          <div className="efc-empty">{emptyText}</div>
        )}
      </div>
    </div>
  );
}
