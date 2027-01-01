import * as React from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon";
import { categoryLabel, categoryOriginal } from "@/freight/data/expenseCategoryLabels";
import { formatNumber } from "@/freight/lib/format";
import type { PnlAmounts, PnlCenterNode, PnlSummary } from "@/freight/lib/selectors/fixedCostsPnl";
import { PNL_FILTERABLE, pnlCellColumns, signedText } from "./cells";
import { CellMenu } from "./CellMenu";
import { accountLines, barScale, statusOf, visibleRows } from "./model";
import { CenterCode, Signed, StatusTag, UsageBar } from "./parts";
import { useEfcLocale } from "./strings";
import { PlanList } from "./PlanList";
import { SortTh } from "./SortTh";
import { flipKey, groupPnlCenters, nextSort, PNL_SORT, sortPnlCenters, type EfcSort } from "./tree";
import { TxList } from "./TxList";
import { useGroupToggles } from "./useGroupToggles";
import { useGroupSection } from "../useSectionAccess";

const COLS = 8;

interface Dash {
  budget?: boolean;
  projected?: boolean;
  actual?: boolean;
  variance?: boolean;
}

export function Ledger({
  summary,
  singleMonth,
  searchActive,
  emptyText,
  onFilterByValue,
  onOpenInActual,
}: {
  summary: PnlSummary;
  singleMonth: boolean;
  searchActive: boolean;
  emptyText: string;
  onFilterByValue?: (field: string, value: string) => void;
  onOpenInActual?: (costCenter: string) => void;
}) {
  const { t, locale } = useEfcLocale();
  const [open, setOpen] = React.useState<ReadonlySet<string>>(() => new Set());
  const [openCat, setOpenCat] = React.useState<ReadonlySet<string>>(() => new Set());
  const [openAcc, setOpenAcc] = React.useState<ReadonlySet<string>>(() => new Set());
  const [groupOpen, toggleGroup] = useGroupToggles(searchActive);
  const [sort, setSort] = React.useState<EfcSort>(PNL_SORT);
  const section = useGroupSection();
  const nodes = React.useMemo(
    () => groupPnlCenters(sortPnlCenters(summary.centers, sort, locale), section),
    [summary.centers, sort, locale, section],
  );
  const box = React.useRef<HTMLDivElement>(null);

  if (summary.centers.length === 0) return <div className="efc-empty">{emptyText}</div>;

  const scale = barScale(summary);
  const heads = {
    budget: t(singleMonth ? "fc.pnl.col.budgetMonth" : "fc.pnl.col.budgetPeriod"),
    projected: t("fc.pnl.col.projected"),
    actual: t("fc.pnl.col.actual"),
    variance: t("fc.pnl.col.variance"),
  };
  const pctText = (a: PnlAmounts) =>
    a.variancePct === null ? "—" : t("efc.pct", { v: formatNumber(Math.round(a.variancePct)) });
  const onSort = (field: string) => setSort((s) => nextSort(s, field, field !== "label"));

  const nums = (a: PnlAmounts, dash: Dash = {}) => {
    const cell = (field: string, text: string) => ({ "data-col": field, "data-value": text });
    const annual = a.annualBudgetUsd ? formatNumber(a.annualBudgetUsd) : "—";
    const budget = dash.budget ? "—" : formatNumber(a.periodBudgetUsd);
    const projected = dash.projected ? "—" : formatNumber(a.projectedUsd);
    const actual = dash.actual ? "—" : formatNumber(a.actualUsd);
    return (
      <>
        <td className="efc-num" data-wide="" data-annual="" {...cell("annualBudgetUsd", annual)}>{annual}</td>
        <td className="efc-num" data-h={heads.budget} {...cell("periodBudgetUsd", budget)}>{budget}</td>
        <td className="efc-num" data-wide="" {...cell("projectedUsd", projected)}>{projected}</td>
        <td className="efc-num" data-h={heads.actual} {...cell("actualUsd", actual)}>{actual}</td>
        <td className="efc-use"><UsageBar amounts={a} scale={scale} /></td>
        <td data-h={heads.variance} {...cell("varianceUsd", dash.variance ? "—" : signedText(a.varianceUsd))}>
          {dash.variance ? "—" : <Signed value={a.varianceUsd} />}
        </td>
        <td className="efc-num" data-wide="" {...cell("variancePct", pctText(a))}>{pctText(a)}</td>
      </>
    );
  };

  const nameButton = (expanded: boolean | undefined, onToggle: () => void, children: React.ReactNode, canOpen = true) => (
    <button
      type="button"
      className="efc-nm"
      aria-expanded={canOpen ? expanded : undefined}
      disabled={!canOpen}
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
    >
      <span className="efc-chev">{canOpen && <HugeiconsIcon icon={ArrowRight01Icon} size={14} strokeWidth={2} />}</span>
      {children}
    </button>
  );

  const centerRows = (c: PnlCenterNode, inGroup: boolean) => {
    const idle = statusOf(c, c.hasActual) === "idle";
    const canOpen = c.categories.length > 0;
    const expanded = open.has(c.key) !== (searchActive && canOpen);
    const inAttr = inGroup ? "" : undefined;
    return (
      <React.Fragment key={c.key}>
        <tr data-l="center" data-in={inAttr} data-idle={idle || undefined} onClick={canOpen ? () => setOpen(flipKey(c.key)) : undefined}>
          <td data-col="costCenter" data-value={c.costCenter}>
            {nameButton(expanded, () => setOpen(flipKey(c.key)), (
              <>
                <CenterCode name={c.costCenter} />
                {c.costCenter}
                {!idle && <StatusTag amounts={c} hasActivity={c.hasActual} />}
              </>
            ), canOpen)}
          </td>
          {nums(c, { budget: !c.hasBudget, projected: !c.hasBudget && !c.projectedUsd, actual: !c.hasActual, variance: idle })}
        </tr>
        {expanded &&
          c.categories.map((cat) => {
            const accounts = accountLines(visibleRows(cat));
            const catKey = `${c.key}/${cat.key}`;
            const catCanOpen = accounts.length > 0 || cat.planRows.length > 0;
            const catOpen = catCanOpen && openCat.has(catKey) !== searchActive;
            return (
              <React.Fragment key={cat.key}>
                <tr data-l="cat" data-in={inAttr} data-can={catCanOpen || undefined} onClick={catCanOpen ? () => setOpenCat(flipKey(catKey)) : undefined}>
                  <td data-col="category" data-value={categoryLabel(cat.category)} title={categoryOriginal(cat.category)}>
                    {nameButton(catOpen, () => setOpenCat(flipKey(catKey)), (
                      <span>
                        {categoryLabel(cat.category)}
                        {accounts.length > 0 && <span className="efc-mut"> · {t("efc.cat.accounts", { n: accounts.length })}</span>}
                      </span>
                    ), catCanOpen)}
                  </td>
                  {nums(cat)}
                </tr>
                { }
                {catOpen && cat.planRows.length > 0 && (
                  <tr data-l="plan" data-in={inAttr}>
                    <td colSpan={COLS}>
                      <PlanList rows={cat.planRows} />
                    </td>
                  </tr>
                )}
                {catOpen &&
                  accounts.map((a) => {
                    const key = `${catKey}/${a.key}`;
                    const accOpen = openAcc.has(key);
                    return (
                      <React.Fragment key={a.key}>
                        <tr data-l="acc" data-in={inAttr} onClick={() => setOpenAcc(flipKey(key))}>
                          <td data-col="accountName" data-value={a.name}>
                            {nameButton(accOpen, () => setOpenAcc(flipKey(key)), (
                              <span>
                                {a.name} <span>· {t("efc.acc.tx", { n: a.count })}</span>
                              </span>
                            ))}
                          </td>
                          <td data-wide="" data-annual="" />
                          <td />
                          <td data-wide="" />
                          <td className="efc-num" data-h={heads.actual} data-col="actualUsd" data-value={formatNumber(a.actualUsd)}>
                            {formatNumber(a.actualUsd)}
                          </td>
                          <td />
                          <td />
                          <td data-wide="" />
                        </tr>
                        {accOpen && (
                          <tr data-l="tx" data-in={inAttr}>
                            <td colSpan={COLS}>
                              <TxList rows={a.rows} costCenter={c.costCenter} onOpenInActual={onOpenInActual} />
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
              </React.Fragment>
            );
          })}
      </React.Fragment>
    );
  };

  const { totals } = summary;
  return (
    <div className="efc-tw" ref={box}>
      <CellMenu
        scrollerRef={box}
        columns={pnlCellColumns(singleMonth)}
        filterable={PNL_FILTERABLE}
        onFilterByValue={onFilterByValue}
        onOpenInActual={onOpenInActual}
        contextKey="fc.tab.pnl"
      />
      <table className="efc-table">
        <thead>
          <tr>
            <SortTh field="label" sort={sort} onSort={onSort}>{t("fc.pnl.col.label")}</SortTh>
            <SortTh field="annualBudgetUsd" sort={sort} onSort={onSort} data-annual="">{t("fc.pnl.col.annual")}</SortTh>
            <SortTh field="periodBudgetUsd" sort={sort} onSort={onSort}>{heads.budget}</SortTh>
            <SortTh field="projectedUsd" sort={sort} onSort={onSort}>{heads.projected}</SortTh>
            <SortTh field="actualUsd" sort={sort} onSort={onSort}>{heads.actual}</SortTh>
            <th scope="col" className="efc-use">{t("efc.col.usage")}</th>
            <SortTh field="varianceUsd" sort={sort} onSort={onSort}>{heads.variance}</SortTh>
            <SortTh field="variancePct" sort={sort} onSort={onSort}>{t("efc.col.pct")}</SortTh>
          </tr>
        </thead>
        <tbody>
          {nodes.map((n) => {
            if (n.kind === "item") return centerRows(n.item, false);
            const gOpen = groupOpen(n.name);
            const toggle = () => toggleGroup(n.name);
            const idle = statusOf(n.totals, n.totals.hasActual) === "idle";
            return (
              <React.Fragment key={`g:${n.name}`}>
                <tr data-l="group" onClick={toggle}>
                  <td data-col="group" data-value={n.name}>
                    {nameButton(gOpen, toggle, (
                      <>
                        <CenterCode name={n.name} />
                        <span>
                          {n.name}
                          <span className="efc-mut">
                            {" · "}
                            {t(n.items.length === 1 ? "fc.budget.group.centersOne" : "fc.budget.group.centers", { n: n.items.length })}
                          </span>
                        </span>
                        {!idle && <StatusTag amounts={n.totals} hasActivity={n.totals.hasActual} />}
                      </>
                    ))}
                  </td>
                  {nums(n.totals, { budget: !n.totals.hasBudget, actual: !n.totals.hasActual, variance: idle })}
                </tr>
                {gOpen && n.items.map((c) => centerRows(c, true))}
              </React.Fragment>
            );
          })}
        </tbody>
        <tfoot>
          <tr>
            <td>{t(searchActive ? "efc.totalFiltered" : "efc.total")}</td>
            {nums(totals)}
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
