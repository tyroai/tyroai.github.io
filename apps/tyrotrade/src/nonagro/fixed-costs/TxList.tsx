import * as React from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import ArrowUpRight01Icon from "@hugeicons/core-free-icons/ArrowUpRight01Icon";
import { cellText, sortFixedCostRows } from "@/freight/components/fixed-costs/FixedCostsTable";
import type { FixedCostField } from "@/freight/components/fixed-costs/columns";
import type { FixedCostRow } from "@/freight/lib/dataverse/fixedCosts";
import { formatCurrency, formatNumber } from "@/freight/lib/format";
import { TX_COLUMNS, TX_FULL_COLUMNS, TX_NUMERIC } from "./cells";
import { SortTh } from "./SortTh";
import { nextSort, type EfcSort } from "./tree";
import { useEfcLocale } from "./strings";

const MAX_LINES = 100;

const TX_SORT: EfcSort = { field: "invoiceDate", dir: "desc" };

const NUMERIC = new Set(["dayDiff", "amountUsd"]);
const LONG = new Set(["party", "description", "companyName"]);

const shownText = (r: FixedCostRow, field: FixedCostField) =>
  field === "amountUsd" ? formatCurrency(r.amountUsd) : cellText(r, field) || "—";

export function TxList({
  rows,
  costCenter,
  full = false,
  onOpenInActual,
}: {
  rows: readonly FixedCostRow[];
  costCenter: string;
  full?: boolean;
  onOpenInActual?: (costCenter: string) => void;
}) {
  const { t } = useEfcLocale();
  const [sort, setSort] = React.useState<EfcSort>(TX_SORT);
  const [all, setAll] = React.useState(false);
  const sorted = React.useMemo(
    () =>
      sort.field === TX_SORT.field && sort.dir === TX_SORT.dir
        ? rows
        : sortFixedCostRows(rows as FixedCostRow[], { field: sort.field as FixedCostField, direction: sort.dir }),
    [rows, sort],
  );
  if (rows.length === 0) return <p className="efc-foot">{t("fc.pnl.noActual")}</p>;
  const columns = full ? TX_FULL_COLUMNS : TX_COLUMNS;
  const shown = full && all ? sorted : sorted.slice(0, MAX_LINES);
  const capped = shown.length < rows.length;
  const onSort = (field: string) => setSort((s) => nextSort(s, field, TX_NUMERIC.has(field)));
  return (
    <div className="efc-tx" data-fc-cost-center={costCenter} data-full={full || undefined}>
      <div className="efc-tx-head">
        {t("fc.pnl.transactionsLabel")}
        <span className="efc-num">
          {capped ? `${formatNumber(shown.length)} / ${formatNumber(rows.length)}` : formatNumber(rows.length)}
        </span>
        <span className="efc-sp" />
        {full && capped && (
          <button type="button" className="efc-txbtn" onClick={() => setAll(true)}>
            {t("efc.tx.showAll", { n: formatNumber(rows.length) })}
          </button>
        )}
        {onOpenInActual && (
          <button type="button" className="efc-txbtn" title={t("fc.pnl.openInActual.hint")} onClick={() => onOpenInActual(costCenter)}>
            {t("fc.pnl.openInActual")}
            <HugeiconsIcon icon={ArrowUpRight01Icon} size={12} strokeWidth={2.2} aria-hidden="true" />
          </button>
        )}
      </div>
      <div className="efc-tx-body">
        <table className="efc-txt">
          <thead>
            <tr>
              {columns.map((c) => (
                <SortTh key={c.field} field={c.field} sort={sort} onSort={onSort} data-col={c.field} data-num={NUMERIC.has(c.field) ? "" : undefined}>
                  {t(c.labelKey)}
                </SortTh>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((r, i) => (
              <tr key={`${r.voucher}-${r.account}-${i}`} data-fc-voucher={r.voucher} data-fc-company={r.companyName}>
                {columns.map((c) => {
                  const field = c.field as FixedCostField;
                  const v = shownText(r, field);
                  return (
                    <td
                      key={c.field}
                      data-col={c.field}
                      data-value={cellText(r, field)}
                      data-num={NUMERIC.has(c.field) || undefined}
                      title={LONG.has(c.field) ? v : undefined}
                    >
                      {v}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
