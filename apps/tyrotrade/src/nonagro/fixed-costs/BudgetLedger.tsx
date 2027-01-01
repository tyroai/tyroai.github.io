import * as React from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon";
import { categoryLabel, categoryOriginal } from "@/freight/data/expenseCategoryLabels";
import { formatDate, formatNumber } from "@/freight/lib/format";
import { monthLabel } from "@/freight/lib/dataverse/budgetCosts";
import { fyMonthLabelFromKey } from "@/freight/lib/monthLabel";
import type { BudgetCenterNode, BudgetTree } from "@/freight/lib/selectors/budgetGroups";
import { BUDGET_FILTERABLE, budgetCellColumns } from "./cells";
import { CellMenu } from "./CellMenu";
import { CenterCode } from "./parts";
import { SortTh } from "./SortTh";
import { useEfcLocale } from "./strings";
import { useGroupToggles } from "./useGroupToggles";
import { useGroupSection } from "../useSectionAccess";
import { BUDGET_SORT, flipKey, groupBudgetCenters, nextSort, sortBudgetCenters, type EfcSort } from "./tree";

function ShareBar({ value, max }: { value: number; max: number }) {
  const pct = max > 0 ? Math.max(0, Math.min(1, value / max)) * 100 : 0;
  return (
    <div className="efc-bar" aria-hidden="true">
      <i className="efc-bar-act" style={{ width: `${pct}%` }} />
    </div>
  );
}

const cell = (field: string, value: string) => ({ "data-col": field, "data-value": value });

export function BudgetLedger({
  tree,
  planned,
  searchActive,
  emptyText,
  onFilterByValue,
}: {
  tree: BudgetTree;
  planned: boolean;
  searchActive: boolean;
  emptyText: string;
  onFilterByValue?: (field: string, value: string) => void;
}) {
  const { t, locale } = useEfcLocale();
  const [open, setOpen] = React.useState<ReadonlySet<string>>(() => new Set());
  const [groupOpen, toggleGroup] = useGroupToggles(searchActive);
  const [sort, setSort] = React.useState<EfcSort>(BUDGET_SORT);
  const section = useGroupSection();
  const years = React.useMemo(
    () => tree.years.map((y) => ({ ...y, nodes: groupBudgetCenters(sortBudgetCenters(y.centers, sort, locale), section) })),
    [tree.years, sort, locale, section],
  );
  const box = React.useRef<HTMLDivElement>(null);
  const heads = {
    period: t(planned ? "fc.pnl.col.projected" : "fc.budget.col.period"),
    annual: t("fc.budget.col.annual"),
    months: t("fc.budget.col.month"),
  };
  const centers = tree.years.flatMap((y) => y.centers);
  if (centers.length === 0) return <div className="efc-empty">{emptyText}</div>;
  const max = Math.max(0, ...years.flatMap((y) => y.nodes.map((n) => (n.kind === "group" ? n.totals : n.item).periodBudgetUsd)));
  const multiYear = tree.years.length > 1;
  const onSort = (field: string) => setSort((s) => nextSort(s, field, field !== "label"));
  const annualText = (v: number) => (planned ? "—" : formatNumber(v));

  const centerRows = (c: BudgetCenterNode, inGroup: boolean) => {
    const expanded = open.has(c.key) !== (searchActive && c.categories.length > 0);
    const inAttr = inGroup ? "" : undefined;
    return (
      <React.Fragment key={c.key}>
        <tr data-l="center" data-in={inAttr} onClick={() => setOpen(flipKey(c.key))}>
          <td {...cell("costCenter", c.costCenter)}>
            <button
              type="button"
              className="efc-nm"
              aria-expanded={expanded}
              onClick={(e) => {
                e.stopPropagation();
                setOpen(flipKey(c.key));
              }}
            >
              <span className="efc-chev"><HugeiconsIcon icon={ArrowRight01Icon} size={14} strokeWidth={2} /></span>
              <CenterCode name={c.costCenter} />
              {c.costCenter}
            </button>
          </td>
          <td className="efc-num" data-h={heads.period} {...cell("periodBudgetUsd", formatNumber(c.periodBudgetUsd))}>{formatNumber(c.periodBudgetUsd)}</td>
          <td className="efc-num" data-h={heads.annual} {...cell("annualBudgetUsd", annualText(c.annualBudgetUsd))}>{annualText(c.annualBudgetUsd)}</td>
          <td className="efc-num" data-h={heads.months} {...cell("monthCount", formatNumber(c.monthCount))}>{formatNumber(c.monthCount)}</td>
          <td className="efc-use"><ShareBar value={c.periodBudgetUsd} max={max} /></td>
        </tr>
        {expanded &&
          c.categories.map((cat) => (
            <React.Fragment key={cat.key}>
              <tr data-l="cat" data-in={inAttr}>
                <td {...cell("category", categoryLabel(cat.category))} title={categoryOriginal(cat.category)}>
                  {categoryLabel(cat.category)}
                  <span className="efc-mut"> · {t("efc.budget.lines", { n: cat.months.length })}</span>
                </td>
                <td className="efc-num" data-h={heads.period} {...cell("periodBudgetUsd", formatNumber(cat.periodBudgetUsd))}>{formatNumber(cat.periodBudgetUsd)}</td>
                <td className="efc-num" data-h={heads.annual} {...cell("annualBudgetUsd", annualText(cat.annualBudgetUsd))}>{annualText(cat.annualBudgetUsd)}</td>
                <td />
                <td />
              </tr>
              {cat.months.map((m) => (
                <tr key={m.key} data-l="acc" data-in={inAttr} data-flat="">
                  { }
                  <td {...cell("monthLabel", m.dateIso ? formatDate(m.dateIso) : monthLabel(m.monthKey, locale))}>
                    <span className="efc-nm">
                      <span className="efc-chev" />
                      <span>
                        {m.dateIso ?? fyMonthLabelFromKey(m.monthKey)}
                        {m.description && <span> · {m.description}</span>}
                      </span>
                    </span>
                  </td>
                  <td className="efc-num" data-h={heads.period} {...cell("periodBudgetUsd", formatNumber(m.monthlyBudgetUsd))}>{formatNumber(m.monthlyBudgetUsd)}</td>
                  <td />
                  <td />
                  <td />
                </tr>
              ))}
            </React.Fragment>
          ))}
      </React.Fragment>
    );
  };

  return (
    <div className="efc-tw" ref={box}>
      <CellMenu
        scrollerRef={box}
        columns={budgetCellColumns(planned)}
        filterable={BUDGET_FILTERABLE}
        onFilterByValue={onFilterByValue}
        contextKey={planned ? "fc.tab.planned" : "fc.tab.budget"}
      />
      <table className="efc-table" data-cols="5">
        <thead>
          <tr>
            <SortTh field="label" sort={sort} onSort={onSort}>{t("fc.budget.col.costCenter")}</SortTh>
            <SortTh field="periodBudgetUsd" sort={sort} onSort={onSort}>{heads.period}</SortTh>
            <SortTh field="annualBudgetUsd" sort={sort} onSort={onSort}>{heads.annual}</SortTh>
            <SortTh field="monthCount" sort={sort} onSort={onSort}>{heads.months}</SortTh>
            <th scope="col" className="efc-use">{t("efc.col.share")}</th>
          </tr>
        </thead>
        <tbody>
          {years.map((y) => (
            <React.Fragment key={y.key}>
              {multiYear && (
                <tr data-l="year">
                  <td colSpan={5} {...cell("fiscalPeriod", y.fiscalPeriod)}>{t("fc.budget.group.year").replace("{v}", y.fiscalPeriod)}</td>
                </tr>
              )}
              {y.nodes.map((n) => {
                if (n.kind === "item") return centerRows(n.item, false);
                const gKey = `${y.key}::${n.name}`;
                const gOpen = groupOpen(gKey);
                const toggle = () => toggleGroup(gKey);
                const { totals } = n;
                return (
                  <React.Fragment key={gKey}>
                    <tr data-l="group" onClick={toggle}>
                      <td {...cell("group", n.name)}>
                        <button
                          type="button"
                          className="efc-nm"
                          aria-expanded={gOpen}
                          onClick={(e) => {
                            e.stopPropagation();
                            toggle();
                          }}
                        >
                          <span className="efc-chev"><HugeiconsIcon icon={ArrowRight01Icon} size={14} strokeWidth={2} /></span>
                          <CenterCode name={n.name} />
                          <span>
                            {n.name}
                            <span className="efc-mut">
                              {" · "}
                              {t(n.items.length === 1 ? "fc.budget.group.centersOne" : "fc.budget.group.centers", { n: n.items.length })}
                            </span>
                          </span>
                        </button>
                      </td>
                      <td className="efc-num" data-h={heads.period} {...cell("periodBudgetUsd", formatNumber(totals.periodBudgetUsd))}>{formatNumber(totals.periodBudgetUsd)}</td>
                      <td className="efc-num" data-h={heads.annual} {...cell("annualBudgetUsd", annualText(totals.annualBudgetUsd))}>{annualText(totals.annualBudgetUsd)}</td>
                      <td className="efc-num" data-h={heads.months} {...cell("monthCount", formatNumber(totals.monthCount))}>{formatNumber(totals.monthCount)}</td>
                      <td className="efc-use"><ShareBar value={totals.periodBudgetUsd} max={max} /></td>
                    </tr>
                    {gOpen && n.items.map((c) => centerRows(c, true))}
                  </React.Fragment>
                );
              })}
            </React.Fragment>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td>{t(searchActive ? "efc.totalFiltered" : "efc.total")}</td>
            <td className="efc-num" data-h={heads.period}>{formatNumber(tree.periodBudgetUsd)}</td>
            <td className="efc-num" data-h={heads.annual}>{annualText(tree.annualBudgetUsd)}</td>
            <td className="efc-num" data-h={t("efc.budget.linesHead")}>{formatNumber(tree.rowCount)}</td>
            <td />
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
