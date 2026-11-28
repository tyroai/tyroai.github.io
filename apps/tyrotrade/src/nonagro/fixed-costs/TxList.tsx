import * as React from "react";
import { FixedCostCellAsk, type CellAskTarget } from "@/freight/components/fixed-costs/FixedCostCellAsk";
import { CellContextMenuHost } from "@/freight/components/fixed-costs/FixedCostsTable";
import type { FixedCostRow } from "@/freight/lib/dataverse/fixedCosts";
import { formatCurrency, formatDate, formatNumber } from "@/freight/lib/format";
import { invoiceMenuItem } from "@/freight/lib/invoiceAsk";
import { useEfcLocale } from "./strings";

/** Trade'in fiş kuyusuyla aynı üst sınır; fazlası Gerçekleşen sekmesinde. */
const MAX_LINES = 100;

/** Trade'in fiş kuyusunun kolonları, aynı ad ve sırayla. Hesap yok: liste hesap satırının altında açılır. */
const TX_COLUMNS = [
  { field: "invoiceDate", labelKey: "fc.col.invoiceDate" },
  { field: "createdDate", labelKey: "fc.col.createdDate" },
  { field: "dayDiff", labelKey: "fc.col.dayDiff" },
  { field: "voucher", labelKey: "fc.col.voucher" },
  { field: "party", labelKey: "fc.col.party" },
  { field: "description", labelKey: "fc.col.description" },
  { field: "amountUsd", labelKey: "fc.col.amount" },
] as const;

const NUMERIC = new Set(["dayDiff", "amountUsd"]);

/**
 * Bir hesabın fişleri. Geniş kutuda tablo, dar kutuda iki satırlık kayıt (kutunun kendi genişliği:
 * Defter'de ve merkez panelinde aynı davranır). Hücreler `data-col`/`data-value`, satır fişin
 * kimliğini taşır: `TxMenu` sağ tıkla ya da uzun basışla Trade'deki menüyü açar.
 */
export function TxList({ rows, costCenter }: { rows: readonly FixedCostRow[]; costCenter: string }) {
  const { t } = useEfcLocale();
  if (rows.length === 0) return <p className="efc-foot">{t("fc.pnl.noActual")}</p>;
  const shown = rows.slice(0, MAX_LINES);
  const date = (iso: string) => (iso ? formatDate(iso) : "—");
  const cells: Record<(typeof TX_COLUMNS)[number]["field"], (r: FixedCostRow) => string> = {
    invoiceDate: (r) => date(r.invoiceDate),
    createdDate: (r) => date(r.createdDate),
    dayDiff: (r) => formatNumber(r.dayDiff),
    voucher: (r) => r.voucher,
    party: (r) => r.party || "—",
    description: (r) => r.description || "—",
    amountUsd: (r) => formatCurrency(r.amountUsd),
  };
  return (
    <div className="efc-tx" data-fc-cost-center={costCenter}>
      <div className="efc-tx-head">
        {t("fc.pnl.transactionsLabel")}
        <span className="efc-num">
          {shown.length < rows.length ? `${formatNumber(shown.length)} / ${formatNumber(rows.length)}` : formatNumber(rows.length)}
        </span>
      </div>
      <div className="efc-tx-body">
        <table className="efc-txt">
          <thead>
            <tr>
              {TX_COLUMNS.map((c) => (
                <th key={c.field} scope="col" data-col={c.field} data-num={NUMERIC.has(c.field) || undefined}>
                  {t(c.labelKey)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((r, i) => (
              <tr key={`${r.voucher}-${r.account}-${i}`} data-fc-voucher={r.voucher} data-fc-company={r.companyName}>
                {TX_COLUMNS.map((c) => {
                  const v = cells[c.field](r);
                  return (
                    <td
                      key={c.field}
                      data-col={c.field}
                      data-value={v}
                      data-num={NUMERIC.has(c.field) || undefined}
                      title={c.field === "party" || c.field === "description" ? v : undefined}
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

/**
 * Fiş satırının menüsü: Trade'deki menünün kendisi (TYRO'ya sor, fatura görseli). Kutudaki bütün
 * fiş listelerine tek dinleyici; fiş dışındaki hücreler `data-col` taşımadığı için menü açmaz.
 */
export function TxMenu({ scrollerRef }: { scrollerRef: React.RefObject<HTMLDivElement | null> }) {
  const { t } = useEfcLocale();
  const [ask, setAsk] = React.useState<CellAskTarget | null>(null);
  return (
    <>
      <CellContextMenuHost
        scrollerRef={scrollerRef}
        columns={TX_COLUMNS}
        onAsk={setAsk}
        extraItems={(ctx) => invoiceMenuItem({ voucher: ctx.voucher, company: ctx.company, t })}
      />
      {ask && <FixedCostCellAsk target={ask} contextPrefix={t("fc.tab.pnl")} onClose={() => setAsk(null)} />}
    </>
  );
}
