import * as React from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon";
import type { FixedCostRow } from "@/freight/lib/dataverse/fixedCosts";
import { categoryLabel, categoryOriginal } from "@/freight/data/expenseCategoryLabels";
import { formatNumber } from "@/freight/lib/format";
import { ACTUAL_FILTERABLE, actualCellColumns } from "./cells";
import { CellMenu } from "./CellMenu";
import { accountLines, type AccountLine } from "./model";
import { CenterCode } from "./parts";
import { SortTh } from "./SortTh";
import { useEfcLocale } from "./strings";
import {
  ACTUAL_SORT,
  categoryLines,
  flipKey,
  groupByCenter,
  groupCenterGroups,
  nextSort,
  sortAccountLines,
  sortCategoryLines,
  sortCenterGroups,
  type CenterGroup,
  type EfcSort,
} from "./tree";
import { TxList } from "./TxList";
import { useGroupToggles } from "./useGroupToggles";
import { useGroupSection } from "../useSectionAccess";

function ShareBar({ value, max }: { value: number; max: number }) {
  const pct = max > 0 ? Math.max(0, Math.min(1, value / max)) * 100 : 0;
  return (
    <div className="efc-bar" aria-hidden="true">
      <i className="efc-bar-act" style={{ width: `${pct}%` }} />
    </div>
  );
}

export function ActualLedger({
  rows,
  totalRows,
  searchActive,
  emptyText,
  onFilterByValue,
}: {
  rows: readonly FixedCostRow[];
  totalRows: number;
  searchActive: boolean;
  emptyText: string;
  onFilterByValue?: (field: string, value: string) => void;
}) {
  const { t, locale } = useEfcLocale();
  const [sort, setSort] = React.useState<EfcSort>(ACTUAL_SORT);
  const groups = React.useMemo(() => groupByCenter(rows), [rows]);
  const section = useGroupSection();
  const nodes = React.useMemo(
    () => groupCenterGroups(sortCenterGroups(groups, sort, locale), section),
    [groups, sort, locale, section],
  );
  const [open, setOpen] = React.useState<ReadonlySet<string>>(() => new Set());
  const [openCat, setOpenCat] = React.useState<ReadonlySet<string>>(() => new Set());
  const [openAcc, setOpenAcc] = React.useState<ReadonlySet<string>>(() => new Set());
  const [groupOpen, toggleGroup] = useGroupToggles(searchActive);
  const box = React.useRef<HTMLDivElement>(null);
  if (groups.length === 0) return <div className="efc-empty">{emptyText}</div>;

  const heads = { actual: t("fc.pnl.col.actual"), tx: t("efc.actual.txHead"), vouchers: t("fc.col.voucher") };
  const max = Math.max(0, ...nodes.map((n) => (n.kind === "group" ? n.totals.amount : n.item.amount)));
  const total = groups.reduce((s, g) => s + g.amount, 0);
  const onSort = (field: string) => setSort((s) => nextSort(s, field, field !== "label"));

  const nameButton = (expanded: boolean, onToggle: () => void, children: React.ReactNode) => (
    <button
      type="button"
      className="efc-nm"
      aria-expanded={expanded}
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
    >
      <span className="efc-chev"><HugeiconsIcon icon={ArrowRight01Icon} size={14} strokeWidth={2} /></span>
      {children}
    </button>
  );
  const figures = (amount: number, tx: number, vouchers: number) => (
    <>
      <td className="efc-num" data-h={heads.actual} data-col="amount" data-value={formatNumber(amount)}>{formatNumber(amount)}</td>
      <td className="efc-num" data-h={heads.tx}>{formatNumber(tx)}</td>
      <td className="efc-num" data-h={heads.vouchers}>{formatNumber(vouchers)}</td>
      <td className="efc-use"><ShareBar value={amount} max={max} /></td>
    </>
  );

  const accountRows = (center: string, catKey: string, a: AccountLine, inAttr: string | undefined) => {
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
          <td className="efc-num" data-h={heads.actual} data-col="amount" data-value={formatNumber(a.actualUsd)}>
            {formatNumber(a.actualUsd)}
          </td>
          <td />
          <td />
          <td />
        </tr>
        {accOpen && (
          <tr data-l="tx" data-in={inAttr}>
            <td colSpan={5}>
              <TxList rows={a.rows} costCenter={center} full />
            </td>
          </tr>
        )}
      </React.Fragment>
    );
  };

  const centerRows = (g: CenterGroup, inGroup: boolean) => {
    const expanded = open.has(g.key) !== searchActive;
    const inAttr = inGroup ? "" : undefined;
    return (
      <React.Fragment key={g.key}>
        <tr data-l="center" data-in={inAttr} onClick={() => setOpen(flipKey(g.key))}>
          <td data-col="costCenter" data-value={g.name}>
            {nameButton(expanded, () => setOpen(flipKey(g.key)), (
              <>
                <CenterCode name={g.name} />
                {g.name}
              </>
            ))}
          </td>
          {figures(g.amount, g.rows.length, g.vouchers)}
        </tr>
        {expanded &&
          sortCategoryLines(categoryLines(g.rows), sort, locale).map((c) => {
            const catKey = `${g.key}/${c.key}`;
            const catOpen = openCat.has(catKey) !== searchActive;
            return (
              <React.Fragment key={c.key}>
                <tr data-l="cat" data-in={inAttr} data-can="" onClick={() => setOpenCat(flipKey(catKey))}>
                  <td data-col="category" data-value={categoryLabel(c.key)} title={categoryOriginal(c.key)}>
                    {nameButton(catOpen, () => setOpenCat(flipKey(catKey)), <span>{categoryLabel(c.key)}</span>)}
                  </td>
                  <td className="efc-num" data-h={heads.actual} data-col="amount" data-value={formatNumber(c.amount)}>{formatNumber(c.amount)}</td>
                  <td className="efc-num" data-h={heads.tx}>{formatNumber(c.rows.length)}</td>
                  <td className="efc-num" data-h={heads.vouchers}>{formatNumber(c.vouchers)}</td>
                  <td />
                </tr>
                {catOpen && sortAccountLines(accountLines(c.rows), sort, locale).map((a) => accountRows(g.name, catKey, a, inAttr))}
              </React.Fragment>
            );
          })}
      </React.Fragment>
    );
  };

  return (
    <div className="efc-tw" ref={box}>
      <CellMenu
        scrollerRef={box}
        columns={actualCellColumns()}
        filterable={ACTUAL_FILTERABLE}
        onFilterByValue={onFilterByValue}
        contextKey="fc.tab.actual"
      />
      <table className="efc-table" data-cols="5">
        <thead>
          <tr>
            <SortTh field="label" sort={sort} onSort={onSort}>{t("fc.col.costCenter")}</SortTh>
            <SortTh field="amount" sort={sort} onSort={onSort}>{heads.actual}</SortTh>
            <SortTh field="tx" sort={sort} onSort={onSort}>{heads.tx}</SortTh>
            <SortTh field="vouchers" sort={sort} onSort={onSort}>{heads.vouchers}</SortTh>
            <th scope="col" className="efc-use">{t("efc.col.share")}</th>
          </tr>
        </thead>
        <tbody>
          {nodes.map((n) => {
            if (n.kind === "item") return centerRows(n.item, false);
            const gOpen = groupOpen(n.name);
            const toggle = () => toggleGroup(n.name);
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
                      </>
                    ))}
                  </td>
                  {figures(n.totals.amount, n.totals.rows, n.totals.vouchers)}
                </tr>
                {gOpen && n.items.map((g) => centerRows(g, true))}
              </React.Fragment>
            );
          })}
        </tbody>
        <tfoot>
          <tr>
            <td>
              {searchActive
                ? t("fc.table.totalFiltered", { count: formatNumber(rows.length), total: formatNumber(totalRows) })
                : t("fc.table.total", { count: formatNumber(rows.length) })}
            </td>
            <td className="efc-num" data-h={heads.actual}>{formatNumber(total)}</td>
            <td className="efc-num" data-h={heads.tx}>{formatNumber(rows.length)}</td>
            <td className="efc-num" data-h={heads.vouchers}>{formatNumber(new Set(rows.map((r) => r.voucher)).size)}</td>
            <td />
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
