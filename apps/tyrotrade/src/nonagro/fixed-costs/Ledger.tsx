import * as React from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon";
import { categoryLabel } from "@/freight/data/expenseCategoryLabels";
import { formatNumber } from "@/freight/lib/format";
import type { PnlAmounts, PnlCenterNode, PnlSummary } from "@/freight/lib/selectors/fixedCostsPnl";
import { accountLines, barScale, statusOf, visibleRows } from "./model";
import { CenterCode, Signed, StatusTag, UsageBar } from "./parts";
import { useEfcLocale } from "./strings";
import { TxList, TxMenu } from "./TxList";

/**
 * Defter: merkez → kategori → hesap → fiş. Her kademe kendi okuyla açılır, hepsi kapalı başlar: merkez
 * kategorilerini, kategori hesaplarını, hesap fişlerini (`TxList`) gösterir. Bütçe kategori düzeyinde
 * tutulur; hesap satırı yalnız gerçekleşeni taşır.
 * Dar alanda aynı satırlar karta döner (efc.css), başlıklar `data-h` ile hücreye iner.
 */
export function Ledger({
  summary,
  singleMonth,
  searchActive,
  emptyText,
}: {
  summary: PnlSummary;
  singleMonth: boolean;
  searchActive: boolean;
  emptyText: string;
}) {
  const { t } = useEfcLocale();
  const [open, setOpen] = React.useState<ReadonlySet<string>>(() => new Set());
  const scale = barScale(summary);
  const heads = {
    budget: t(singleMonth ? "fc.pnl.col.budgetMonth" : "fc.pnl.col.budgetPeriod"),
    projected: t("fc.pnl.col.projected"),
    actual: t("fc.pnl.col.actual"),
    variance: t("fc.pnl.col.variance"),
  };
  const pctText = (a: PnlAmounts) =>
    a.variancePct === null ? "—" : t("efc.pct", { v: formatNumber(Math.round(a.variancePct)) });
  const flip = (key: string) => (prev: ReadonlySet<string>) => {
    const next = new Set(prev);
    if (!next.delete(key)) next.add(key);
    return next;
  };
  const toggle = (key: string) => setOpen(flip(key));
  // Hesap satırı açılınca altında fişleri (Trade'in fiş kuyusu gibi); anahtar merkez/kategori/hesap.
  const [openAcc, setOpenAcc] = React.useState<ReadonlySet<string>>(() => new Set());
  const toggleAcc = (key: string) => setOpenAcc(flip(key));
  // Kategori açılınca altında hesapları; anahtar merkez/kategori.
  const [openCat, setOpenCat] = React.useState<ReadonlySet<string>>(() => new Set());
  const toggleCat = (key: string) => setOpenCat(flip(key));
  const box = React.useRef<HTMLDivElement>(null);

  if (summary.centers.length === 0) return <div className="efc-empty">{emptyText}</div>;

  const centerRows = (c: PnlCenterNode) => {
    const idle = statusOf(c, c.hasActual) === "idle";
    // Arama bir hareketi tuttuysa satır kendiliğinden açık gelir: eşleşme gizli kalmasın.
    const expanded = open.has(c.key) !== (searchActive && c.categories.length > 0);
    const canOpen = c.categories.length > 0;
    return (
      <React.Fragment key={c.key}>
        <tr data-l="center" data-idle={idle || undefined} onClick={canOpen ? () => toggle(c.key) : undefined}>
          <td>
            <button
              type="button"
              className="efc-nm"
              aria-expanded={canOpen ? expanded : undefined}
              disabled={!canOpen}
              onClick={(e) => {
                e.stopPropagation();
                toggle(c.key);
              }}
            >
              <span className="efc-chev">{canOpen && <HugeiconsIcon icon={ArrowRight01Icon} size={14} strokeWidth={2} />}</span>
              <CenterCode name={c.costCenter} />
              {c.costCenter}
              {!idle && <StatusTag amounts={c} hasActivity={c.hasActual} />}
            </button>
          </td>
          <td className="efc-num" data-h={heads.budget}>{c.hasBudget ? formatNumber(c.periodBudgetUsd) : "—"}</td>
          <td className="efc-num" data-wide="">{c.hasBudget || c.projectedUsd ? formatNumber(c.projectedUsd) : "—"}</td>
          <td className="efc-num" data-h={heads.actual}>{c.hasActual ? formatNumber(c.actualUsd) : "—"}</td>
          <td className="efc-use"><UsageBar amounts={c} scale={scale} /></td>
          <td data-h={heads.variance}>{idle ? "—" : <Signed value={c.varianceUsd} />}</td>
          <td className="efc-num" data-wide="">{pctText(c)}</td>
        </tr>
        {expanded &&
          c.categories.map((cat) => {
            const accounts = accountLines(visibleRows(cat));
            const catKey = `${c.key}/${cat.key}`;
            const catCanOpen = accounts.length > 0;
            // Merkezdeki kuralın aynısı: arama bir hareketi tuttuysa kategori açık gelir.
            const catOpen = catCanOpen && openCat.has(catKey) !== searchActive;
            return (
              <React.Fragment key={cat.key}>
                <tr data-l="cat" data-can={catCanOpen || undefined} onClick={catCanOpen ? () => toggleCat(catKey) : undefined}>
                  <td>
                    <button
                      type="button"
                      className="efc-nm"
                      aria-expanded={catCanOpen ? catOpen : undefined}
                      disabled={!catCanOpen}
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleCat(catKey);
                      }}
                    >
                      <span className="efc-chev">{catCanOpen && <HugeiconsIcon icon={ArrowRight01Icon} size={14} strokeWidth={2} />}</span>
                      <span>
                        {categoryLabel(cat.category)}
                        {catCanOpen && <span className="efc-mut"> · {t("efc.cat.accounts", { n: accounts.length })}</span>}
                      </span>
                    </button>
                  </td>
                  <td className="efc-num" data-h={heads.budget}>{formatNumber(cat.periodBudgetUsd)}</td>
                  <td className="efc-num" data-wide="">{formatNumber(cat.projectedUsd)}</td>
                  <td className="efc-num" data-h={heads.actual}>{formatNumber(cat.actualUsd)}</td>
                  <td className="efc-use"><UsageBar amounts={cat} scale={scale} /></td>
                  <td data-h={heads.variance}><Signed value={cat.varianceUsd} /></td>
                  <td className="efc-num" data-wide="">{pctText(cat)}</td>
                </tr>
                {catOpen && accounts.map((a) => {
                  const key = `${c.key}/${cat.key}/${a.key}`;
                  const accOpen = openAcc.has(key);
                  return (
                    <React.Fragment key={a.key}>
                      <tr data-l="acc" onClick={() => toggleAcc(key)}>
                        <td>
                          <button
                            type="button"
                            className="efc-nm"
                            aria-expanded={accOpen}
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleAcc(key);
                            }}
                          >
                            <span className="efc-chev"><HugeiconsIcon icon={ArrowRight01Icon} size={14} strokeWidth={2} /></span>
                            <span>
                              {a.name} <span>· {t("efc.acc.tx", { n: a.count })}</span>
                            </span>
                          </button>
                        </td>
                        <td />
                        <td data-wide="" />
                        <td className="efc-num" data-h={heads.actual}>{formatNumber(a.actualUsd)}</td>
                        <td />
                        <td />
                        <td data-wide="" />
                      </tr>
                      {accOpen && (
                        <tr data-l="tx">
                          <td colSpan={7}>
                            <TxList rows={a.rows} costCenter={c.costCenter} />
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
      <TxMenu scrollerRef={box} />
      <table className="efc-table">
        <thead>
          <tr>
            <th scope="col">{t("fc.pnl.col.label")}</th>
            <th scope="col">{heads.budget}</th>
            <th scope="col">{heads.projected}</th>
            <th scope="col">{heads.actual}</th>
            <th scope="col" className="efc-use">{t("efc.col.usage")}</th>
            <th scope="col">{heads.variance}</th>
            <th scope="col">{t("efc.col.pct")}</th>
          </tr>
        </thead>
        <tbody>{summary.centers.map(centerRows)}</tbody>
        <tfoot>
          <tr>
            <td>{t(searchActive ? "efc.totalFiltered" : "efc.total")}</td>
            <td className="efc-num" data-h={heads.budget}>{formatNumber(totals.periodBudgetUsd)}</td>
            <td className="efc-num" data-wide="">{formatNumber(totals.projectedUsd)}</td>
            <td className="efc-num" data-h={heads.actual}>{formatNumber(totals.actualUsd)}</td>
            <td className="efc-use"><UsageBar amounts={totals} scale={scale} /></td>
            <td data-h={heads.variance}><Signed value={totals.varianceUsd} /></td>
            <td className="efc-num" data-wide="">{pctText(totals)}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
