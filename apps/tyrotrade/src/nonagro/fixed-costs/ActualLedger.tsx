import * as React from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon";
import { costCenterLabel } from "@/freight/data/costCenterLabels";
import type { FixedCostRow } from "@/freight/lib/dataverse/fixedCosts";
import { formatNumber } from "@/freight/lib/format";
import { accountLines } from "./model";
import { CenterCode } from "./parts";
import { useEfcLocale } from "./strings";
import { TxList, TxMenu } from "./TxList";

interface CenterGroup {
  key: string;
  name: string;
  rows: FixedCostRow[];
  amount: number;
  vouchers: number;
}

function groupByCenter(rows: readonly FixedCostRow[]): CenterGroup[] {
  const map = new Map<string, CenterGroup>();
  for (const r of rows) {
    const name = costCenterLabel(r.costCenter);
    let g = map.get(name);
    if (!g) map.set(name, (g = { key: name, name, rows: [], amount: 0, vouchers: 0 }));
    g.rows.push(r);
    g.amount += r.amountUsd;
  }
  for (const g of map.values()) g.vouchers = new Set(g.rows.map((r) => r.voucher)).size;
  return [...map.values()].sort((a, b) => b.amount - a.amount);
}

/**
 * Gerçekleşen sekmesinin defteri: ilk sekmedeki defterle (`Ledger`) aynı tablo ve aynı dar alan
 * kartı. Merkez → hesap → fiş (`TxList`, ilk sekmedeki fiş listesinin aynısı). Merkezler tutara
 * göre büyükten küçüğe; arama satır tuttuysa merkez açık gelir.
 */
export function ActualLedger({
  rows,
  searchActive,
  emptyText,
}: {
  rows: readonly FixedCostRow[];
  searchActive: boolean;
  emptyText: string;
}) {
  const { t } = useEfcLocale();
  const groups = React.useMemo(() => groupByCenter(rows), [rows]);
  const [open, setOpen] = React.useState<ReadonlySet<string>>(() => new Set());
  const [openAcc, setOpenAcc] = React.useState<ReadonlySet<string>>(() => new Set());
  const flip = (key: string) => (prev: ReadonlySet<string>) => {
    const next = new Set(prev);
    if (!next.delete(key)) next.add(key);
    return next;
  };
  const box = React.useRef<HTMLDivElement>(null);
  if (groups.length === 0) return <div className="efc-empty">{emptyText}</div>;

  const heads = { actual: t("fc.pnl.col.actual"), tx: t("efc.actual.txHead"), vouchers: t("fc.col.voucher") };
  const max = groups[0]?.amount ?? 0;
  const total = groups.reduce((s, g) => s + g.amount, 0);

  return (
    <div className="efc-tw" ref={box}>
      <TxMenu scrollerRef={box} />
      <table className="efc-table" data-cols="5">
        <thead>
          <tr>
            <th scope="col">{t("fc.col.costCenter")}</th>
            <th scope="col">{heads.actual}</th>
            <th scope="col">{heads.tx}</th>
            <th scope="col">{heads.vouchers}</th>
            <th scope="col" className="efc-use">{t("efc.col.share")}</th>
          </tr>
        </thead>
        <tbody>
          {groups.map((g) => {
            const expanded = open.has(g.key) !== searchActive;
            const pct = max > 0 ? Math.max(0, Math.min(1, g.amount / max)) * 100 : 0;
            return (
              <React.Fragment key={g.key}>
                <tr data-l="center" onClick={() => setOpen(flip(g.key))}>
                  <td>
                    <button
                      type="button"
                      className="efc-nm"
                      aria-expanded={expanded}
                      onClick={(e) => {
                        e.stopPropagation();
                        setOpen(flip(g.key));
                      }}
                    >
                      <span className="efc-chev"><HugeiconsIcon icon={ArrowRight01Icon} size={14} strokeWidth={2} /></span>
                      <CenterCode name={g.name} />
                      {g.name}
                    </button>
                  </td>
                  <td className="efc-num" data-h={heads.actual}>{formatNumber(g.amount)}</td>
                  <td className="efc-num" data-h={heads.tx}>{formatNumber(g.rows.length)}</td>
                  <td className="efc-num" data-h={heads.vouchers}>{formatNumber(g.vouchers)}</td>
                  <td className="efc-use">
                    <div className="efc-bar" aria-hidden="true">
                      <i className="efc-bar-act" style={{ width: `${pct}%` }} />
                    </div>
                  </td>
                </tr>
                {expanded &&
                  accountLines(g.rows).map((a) => {
                    const key = `${g.key}/${a.key}`;
                    const accOpen = openAcc.has(key);
                    return (
                      <React.Fragment key={a.key}>
                        <tr data-l="acc" onClick={() => setOpenAcc(flip(key))}>
                          <td>
                            <button
                              type="button"
                              className="efc-nm"
                              aria-expanded={accOpen}
                              onClick={(e) => {
                                e.stopPropagation();
                                setOpenAcc(flip(key));
                              }}
                            >
                              <span className="efc-chev"><HugeiconsIcon icon={ArrowRight01Icon} size={14} strokeWidth={2} /></span>
                              <span>
                                {a.name} <span>· {t("efc.acc.tx", { n: a.count })}</span>
                              </span>
                            </button>
                          </td>
                          <td className="efc-num" data-h={heads.actual}>{formatNumber(a.actualUsd)}</td>
                          <td />
                          <td />
                          <td />
                        </tr>
                        {accOpen && (
                          <tr data-l="tx">
                            <td colSpan={5}>
                              <TxList rows={a.rows} costCenter={g.name} />
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
              </React.Fragment>
            );
          })}
        </tbody>
        <tfoot>
          <tr>
            <td>{t(searchActive ? "efc.totalFiltered" : "efc.total")}</td>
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
