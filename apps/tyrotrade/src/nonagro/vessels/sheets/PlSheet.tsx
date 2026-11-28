import type * as React from "react";
import ChartBarLineIcon from "@hugeicons/core-free-icons/ChartBarLineIcon";
import { identOf, subForRealizedLine, useBudgetSales } from "@/freight/components/details/budgetSales/useBudgetSales";
import { expenseLabel } from "@/freight/lib/dataverse/expenseNames";
import { formatCurrency, formatNumber } from "@/freight/lib/format";
import { usd, usdM, useMargin, useVoyageName } from "../fmt";
import type { Voyage } from "../model";
import { useEvoLocale } from "../strings";
import { DualBar, EvoSheet, FoldRow, RecLine, type RowMenu } from "./EvoSheet";

const signed = (x: number) => `${x > 0 ? "+" : x < 0 ? "−" : ""}${usdM(Math.abs(x))}`;

/** Bir taraf (tahmini ya da gerçekleşen) satırlarının başlığı ve listesi. */
function Side({ k, title, n, loading, children }: { k: "est" | "real"; title: string; n: number; loading?: boolean; children: React.ReactNode }) {
  const { t } = useEvoLocale();
  return (
    // Tutar kendi tarafının kolonunda: tahmini satır Tahmini, gerçekleşen satır Gerçekleşen altında.
    <div className="evo-side" data-k={k}>
      <h4>
        {title} <span className="num">{loading ? t("evo.ps.loading") : n || t("evo.ps.none")}</span>
      </h4>
      {children}
    </div>
  );
}

/**
 * K&Z dökümü: satış, alım ve gider; her biri tahmini ve gerçekleşen yan yana, aynı ölçekte çubukla.
 * Satıra basınca iki tarafın satırları açılır (fatura, alım faturası, masraf fişi; sağ tık menüsü).
 * Rakamlar Sefer Takibi'ndeki Gerçekleşen K&Z kartının kancasından (`useBudgetSales`).
 */
export function PlSheet({ v, open, onOpenChange }: { v: Voyage; open: boolean; onOpenChange: (open: boolean) => void }) {
  const { t } = useEvoLocale();
  const margin = useMargin();
  const name = useVoyageName();
  const b = useBudgetSales(v.project);
  const cur = b.lineCurrency;
  const realAny = b.gerceklesenSatisUsd !== 0 || b.gerceklesenAlimUsd !== 0 || b.gerceklesenGiderUsd !== 0;
  const diff = b.gerceklesenKZ - b.tahminiKZ;
  const max = Math.max(1, ...[b.tahminiSatisUsd, b.gerceklesenSatisUsd, b.tahminiAlimUsd, b.gerceklesenAlimUsd, b.tahminiGiderUsd, b.gerceklesenGiderUsd].map(Math.abs));
  const pctOf = (x: number, base: number) => (base ? `${x < 0 ? "−" : "+"}${margin(Math.abs((x / base) * 100))}` : undefined);
  const ask = (menu: RowMenu, e: React.MouseEvent, context: string, value: number, voucher: string | undefined, kind: "salesInvoice" | "salesOrder" | "purchaseInvoice" | "purchaseOrder" | "expense") =>
    menu.open(e, { context, value: usd(Math.abs(value)), voucher, kind, project: v.no });

  return (
    <EvoSheet
      open={open}
      onOpenChange={onOpenChange}
      icon={ChartBarLineIcon}
      title={t("evo.ps.title")}
      subtitle={`${name(v)} · ${v.no}`}
      kpis={[
        { label: t("evo.ps.estPl"), value: signed(b.tahminiKZ), sub: b.tahminiMargin !== null ? t("evo.ps.margin", { v: margin(b.tahminiMargin) }) : undefined, tone: b.tahminiKZ < 0 ? "neg" : undefined },
        {
          label: t("evo.ps.realPl"),
          value: realAny ? signed(b.gerceklesenKZ) : "—",
          sub: realAny && b.gerceklesenMargin !== null ? t("evo.ps.margin", { v: margin(b.gerceklesenMargin) }) : undefined,
          tone: !realAny ? undefined : b.gerceklesenKZ < 0 ? "neg" : "accent",
        },
        { label: t("evo.ps.diff"), value: realAny ? signed(diff) : "—", sub: realAny ? pctOf(diff, b.tahminiKZ) : undefined, tone: !realAny ? undefined : diff < 0 ? "neg" : "pos" },
      ]}
      note={
        realAny
          ? `${t(diff >= 0 ? "evo.m.above" : "evo.m.below", { usd: usdM(Math.abs(diff)) })}. ${t("evo.ps.note.parts", {
              s: signed(b.gerceklesenSatisUsd - b.tahminiSatisUsd),
              p: signed(b.gerceklesenAlimUsd - b.tahminiAlimUsd),
              e: signed(b.gerceklesenGiderUsd - b.tahminiGiderUsd),
            })}`
          : undefined
      }
    >
      {(menu) => (
        <>
          <div className="evo-xs-bar">
            <h3 className="evo-xs-h">{t("evo.ps.flow")}</h3>
            <span className="evo-xs-legend" aria-hidden="true">
              <i data-k="est" /> {t("evo.xs.estimated")} <i data-k="real" /> {t("evo.xs.realized")}
            </span>
          </div>
          <div className="evo-xs-cols" aria-hidden="true" style={{ ["--c" as string]: 3 }}>
            <span />
            <span>{t("evo.xs.estimated")}</span>
            <span>{t("evo.xs.realized")}</span>
            <span>{t("evo.xs.diff")}</span>
          </div>
          <FoldRow
            name={t("evo.ps.sales")}
            bar={<DualBar est={b.tahminiSatisUsd} real={b.gerceklesenSatisUsd} max={max} />}
            cells={[{ value: usdM(b.tahminiSatisUsd) }, { value: usdM(b.gerceklesenSatisUsd) }, { value: signed(b.gerceklesenSatisUsd - b.tahminiSatisUsd), tone: b.gerceklesenSatisUsd >= b.tahminiSatisUsd ? "pos" : "neg" }]}
          >
            <Side k="est" title={t("evo.ps.estLines")} n={b.tahminiSalesLines.length}>
              {b.tahminiSalesLines.map((l, i) => (
                <RecLine key={i} name={l.label} sub={`${formatNumber(l.tons, 0)} t × ${formatCurrency(l.price, cur, { maximumFractionDigits: 2 })} / t`} value={formatCurrency(l.totalNative, cur)} />
              ))}
            </Side>
            <Side k="real" title={t("evo.ps.realLines")} n={b.gerceklesenSalesLines.length} loading={b.invoicesFetching}>
              {b.gerceklesenSalesLines.map((l, i) => (
                <RecLine
                  key={i}
                  ident={identOf(t("evo.ps.order"), l.orderNo, l.invoiceNo)}
                  name={l.label}
                  sub={subForRealizedLine(l)}
                  value={usd(l.totalUsd)}
                  onMenu={(e) => ask(menu, e, `${t("evo.ps.sales")} — ${l.label}`, l.totalUsd, l.invoiceNo || l.orderNo || undefined, l.invoiceNo ? "salesInvoice" : "salesOrder")}
                />
              ))}
            </Side>
          </FoldRow>
          <FoldRow
            name={t("evo.ps.purchase")}
            bar={<DualBar est={b.tahminiAlimUsd} real={b.gerceklesenAlimUsd} max={max} />}
            cells={[{ value: usdM(b.tahminiAlimUsd) }, { value: usdM(b.gerceklesenAlimUsd) }, { value: signed(b.gerceklesenAlimUsd - b.tahminiAlimUsd), tone: b.gerceklesenAlimUsd <= b.tahminiAlimUsd ? "pos" : "neg" }]}
          >
            <Side k="est" title={t("evo.ps.estLines")} n={b.tahminiPurchaseLines.length}>
              {b.tahminiPurchaseLines.map((l, i) => (
                <RecLine key={i} name={l.label} sub={`${formatNumber(l.tons, 0)} t × ${formatCurrency(l.price, cur, { maximumFractionDigits: 2 })} / t`} value={formatCurrency(l.totalNative, cur)} />
              ))}
            </Side>
            <Side k="real" title={t("evo.ps.realLines")} n={b.gerceklesenPurchaseLines.length} loading={b.purchasesFetching}>
              {b.gerceklesenPurchaseLines.map((l, i) => (
                <RecLine
                  key={i}
                  ident={identOf(t("evo.ps.order"), l.orderNo, l.invoiceNo)}
                  name={l.label}
                  sub={subForRealizedLine(l)}
                  value={usd(l.totalUsd)}
                  onMenu={(e) => ask(menu, e, `${t("evo.ps.purchase")} — ${l.label}`, l.totalUsd, l.invoiceNo || l.orderNo || undefined, l.invoiceNo ? "purchaseInvoice" : "purchaseOrder")}
                />
              ))}
            </Side>
          </FoldRow>
          <FoldRow
            name={t("evo.ps.expense")}
            bar={<DualBar est={b.tahminiGiderUsd} real={b.gerceklesenGiderUsd} max={max} />}
            cells={[{ value: usdM(b.tahminiGiderUsd) }, { value: usdM(b.gerceklesenGiderUsd) }, { value: signed(b.gerceklesenGiderUsd - b.tahminiGiderUsd), tone: b.gerceklesenGiderUsd <= b.tahminiGiderUsd ? "pos" : "neg" }]}
          >
            <Side k="est" title={t("evo.ps.estLines")} n={b.tahminiExpenseLines.length}>
              {b.tahminiExpenseLines.map((l, i) => {
                const code = (l.code ?? "").trim();
                const own = (l.name ?? "").trim();
                const looked = expenseLabel(b.expenseCompany, code);
                const label = own && own !== code && own !== "Diğer" ? own : looked !== code ? looked : own || code;
                const unit = `${formatNumber(l.tons, 0)} t × ${formatCurrency(l.unitPriceUsd, "USD", { maximumFractionDigits: 2 })} / t`;
                return <RecLine key={i} name={label} sub={code && code !== label ? `${code} · ${unit}` : unit} value={usd(l.totalUsd)} />;
              })}
            </Side>
            <Side k="real" title={t("evo.ps.realLines")} n={b.gerceklesenExpenseLines.length} loading={b.expenseFetching}>
              {b.gerceklesenExpenseLines.map((l, i) => (
                <RecLine
                  key={i}
                  ident={l.expensenum ? `${t("evo.ps.expNo")}: ${l.expensenum}` : undefined}
                  name={l.label}
                  sub={[l.expenseId, l.isReflection ? t("evo.ps.reflection") : ""].filter(Boolean).join(" · ")}
                  value={`${l.isReflection ? "+" : "−"}${usd(Math.abs(l.totalUsd))}`}
                  tone={l.isReflection ? "pos" : undefined}
                  onMenu={(e) => ask(menu, e, `${t("evo.ps.expense")} — ${l.label}`, l.totalUsd, l.expensenum || undefined, "expense")}
                />
              ))}
            </Side>
          </FoldRow>
          <div className="evo-fold" data-total="">
            <div className="evo-fold-head" style={{ ["--c" as string]: 3 }}>
              <span className="nm">
                <b>{t("evo.ps.pl")}</b>
              </span>
              <span className={`num c ${b.tahminiKZ < 0 ? "evo-neg" : ""}`}>{signed(b.tahminiKZ)}</span>
              <span className={`num c ${!realAny ? "evo-mut" : b.gerceklesenKZ < 0 ? "evo-neg" : "evo-pos"}`}>{realAny ? signed(b.gerceklesenKZ) : "—"}</span>
              <span className={`num c ${!realAny ? "evo-mut" : diff < 0 ? "evo-neg" : "evo-pos"}`}>{realAny ? signed(diff) : "—"}</span>
              <span className="chev" />
            </div>
          </div>
          <p className="evo-xs-hint">{t("evo.xs.menuHint")}</p>
        </>
      )}
    </EvoSheet>
  );
}
