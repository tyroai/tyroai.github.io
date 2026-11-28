import * as React from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon";
import { categoryLabel } from "@/freight/data/expenseCategoryLabels";
import { formatNumber } from "@/freight/lib/format";
import { fyMonthLabelFromKey } from "@/freight/lib/monthLabel";
import type { BudgetCenterNode, BudgetTree } from "@/freight/lib/selectors/budgetGroups";
import { CenterCode } from "./parts";
import { useEfcLocale } from "./strings";

/** Payın çubuğu: satırın tutarı, en büyük merkezin tutarına göre (ilk sekmedeki kullanım çubuğunun dili). */
function ShareBar({ value, max }: { value: number; max: number }) {
  const pct = max > 0 ? Math.max(0, Math.min(1, value / max)) * 100 : 0;
  return (
    <div className="efc-bar" aria-hidden="true">
      <i className="efc-bar-act" style={{ width: `${pct}%` }} />
    </div>
  );
}

/**
 * Bütçe ve Planlanan sekmelerinin defteri: ilk sekmedeki defterle (`Ledger`) aynı tablo, aynı
 * satır kademeleri ve aynı dar alan kartı. Merkez → kategori → ay; Planlanan'da ay satırı kaydın
 * gününü ve açıklamasını taşır. Birden çok mali yıl varsa yıl başlığı araya girer.
 */
export function BudgetLedger({
  tree,
  planned,
  searchActive,
  emptyText,
}: {
  tree: BudgetTree;
  planned: boolean;
  searchActive: boolean;
  emptyText: string;
}) {
  const { t } = useEfcLocale();
  const [open, setOpen] = React.useState<ReadonlySet<string>>(() => new Set());
  const toggle = (key: string) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (!next.delete(key)) next.add(key);
      return next;
    });
  const heads = {
    period: t(planned ? "fc.pnl.col.projected" : "fc.budget.col.period"),
    annual: t("fc.budget.col.annual"),
    months: t("fc.budget.col.month"),
  };
  const centers = tree.years.flatMap((y) => y.centers);
  if (centers.length === 0) return <div className="efc-empty">{emptyText}</div>;
  const max = Math.max(...centers.map((c) => c.periodBudgetUsd), 0);
  const multiYear = tree.years.length > 1;

  const centerRows = (c: BudgetCenterNode) => {
    // Arama bir satırı tuttuysa merkez kendiliğinden açık gelir: eşleşme gizli kalmasın.
    const expanded = open.has(c.key) !== (searchActive && c.categories.length > 0);
    return (
      <React.Fragment key={c.key}>
        <tr data-l="center" onClick={() => toggle(c.key)}>
          <td>
            <button
              type="button"
              className="efc-nm"
              aria-expanded={expanded}
              onClick={(e) => {
                e.stopPropagation();
                toggle(c.key);
              }}
            >
              <span className="efc-chev"><HugeiconsIcon icon={ArrowRight01Icon} size={14} strokeWidth={2} /></span>
              <CenterCode name={c.costCenter} />
              {c.costCenter}
            </button>
          </td>
          <td className="efc-num" data-h={heads.period}>{formatNumber(c.periodBudgetUsd)}</td>
          <td className="efc-num" data-h={heads.annual}>{planned ? "—" : formatNumber(c.annualBudgetUsd)}</td>
          <td className="efc-num" data-h={heads.months}>{formatNumber(c.monthCount)}</td>
          <td className="efc-use"><ShareBar value={c.periodBudgetUsd} max={max} /></td>
        </tr>
        {expanded &&
          c.categories.map((cat) => (
            <React.Fragment key={cat.key}>
              <tr data-l="cat">
                <td>
                  {categoryLabel(cat.category)}
                  <span className="efc-mut"> · {t("efc.budget.lines", { n: cat.months.length })}</span>
                </td>
                <td className="efc-num" data-h={heads.period}>{formatNumber(cat.periodBudgetUsd)}</td>
                <td className="efc-num" data-h={heads.annual}>{planned ? "—" : formatNumber(cat.annualBudgetUsd)}</td>
                <td />
                <td />
              </tr>
              {cat.months.map((m) => (
                <tr key={m.key} data-l="acc" data-flat="">
                  <td>
                    <span className="efc-nm">
                      <span className="efc-chev" />
                      <span>
                        {m.dateIso ?? fyMonthLabelFromKey(m.monthKey)}
                        {m.description && <span> · {m.description}</span>}
                      </span>
                    </span>
                  </td>
                  <td className="efc-num" data-h={heads.period}>{formatNumber(m.monthlyBudgetUsd)}</td>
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
    <div className="efc-tw">
      <table className="efc-table" data-cols="5">
        <thead>
          <tr>
            <th scope="col">{t("fc.budget.col.costCenter")}</th>
            <th scope="col">{heads.period}</th>
            <th scope="col">{heads.annual}</th>
            <th scope="col">{heads.months}</th>
            <th scope="col" className="efc-use">{t("efc.col.share")}</th>
          </tr>
        </thead>
        <tbody>
          {tree.years.map((y) => (
            <React.Fragment key={y.key}>
              {multiYear && (
                <tr data-l="year">
                  <td colSpan={5}>{t("fc.budget.group.year").replace("{v}", y.fiscalPeriod)}</td>
                </tr>
              )}
              {y.centers.map(centerRows)}
            </React.Fragment>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td>{t(searchActive ? "efc.totalFiltered" : "efc.total")}</td>
            <td className="efc-num" data-h={heads.period}>{formatNumber(tree.periodBudgetUsd)}</td>
            <td className="efc-num" data-h={heads.annual}>{planned ? "—" : formatNumber(tree.annualBudgetUsd)}</td>
            <td className="efc-num" data-h={t("efc.budget.linesHead")}>{formatNumber(tree.rowCount)}</td>
            <td />
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
