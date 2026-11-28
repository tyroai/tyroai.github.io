import * as React from "react";
import { useLocale } from "@/hooks/useLocale";
import { formatNumber } from "@/freight/lib/format";
import { fyMonthLabelFromKey } from "@/freight/lib/monthLabel";
import { ChevronDown, ChevronRight } from "@/freight/icons";
import {
  PNL_STATEMENT_LINES,
  type PnlStatement,
  type PnlStatementLine,
  type PnlStatementSegment,
} from "@/freight/data/pnlStatements";
import { cn } from "@/lib/utils";

/**
 * Detay panelinin İKİNCİ görünümü — "Kompakt" (2026-09-29, istek üzerine).
 *
 * Departmanın aylık sunumundaki "COMBINED P&L / YTD" slaydının uygulama içi
 * hâli, SEGMENT BAZLI: liste segmentleri sayar, bir segmente basınca o
 * segmentin tam P&L tablosu satırın altında açılır. Veri
 * `scripts/build-pnl-statements.py` → `pnlStatements.ts`.
 *
 * ⚠️ **AKORDİYON: AYNI ANDA TEK SEGMENT.** 18 satır × 14 segment; çoklu
 * açıkken bir tablo ekranı doldurup sonrakini görünmez yapardı. Ay
 * akordiyonunun (Liste görünümü) ve Sabit Giderler'in kararıyla aynı.
 * Açılışta HİÇBİRİ açık değil (istek üzerine) — liste önce taranır.
 *
 * ⚠️ **RAKAMLAR BİN USD, SLAYT GİBİ.** Liste görünümü tam dolar basıyor;
 * burası sunumun kendi birimini kullanıyor ki iki ekranı yan yana koyan
 * satır satır karşılaştırabilsin. Birim başlıkta bir kez yazılı.
 *
 * ⚠️ **SATIR ADLARI ÇEVRİLMEZ** — slaydın kendi yazımı (segment adının
 * kuralıyla aynı). "EM Reflections" sayfadaki `International Reflections`
 * satırıdır; slayt o adı kullanıyor.
 *
 * ⚠️ **FORECAST KOLONU YOK**: sunumda tam P&L olarak durmuyor, uydurulmadı.
 * Ekranda ayrıca yazılmaz (istek üzerine).
 *
 * ⚠️ **RENK YALNIZ YARGI SATIRLARINDA VE YALNIZ NEGATİFTE** — Liste
 * görünümünün `judgeInk` kuralı. Gider satırları hep negatiftir; boyamak
 * tabloyu sahte bir alarm panosuna çevirirdi.
 */

/** Kalın basılan sonuç satırları — slaytın kalınları. */
const RESULT_LINES = new Set<PnlStatementLine>([
  "netRevenue",
  "grossProfit",
  "contributionMargin",
  "ebit",
  "ebitda",
  "ebt",
]);
/** Kırmızıya boyanabilen yargı satırları (gelir değil, KÂR kademeleri). */
const JUDGE_LINES = new Set<PnlStatementLine>([
  "grossProfit",
  "contributionMargin",
  "ebit",
  "ebitda",
  "ebt",
]);
/** Total Fixed Expenses'in dört alt kalemi — girintili, italik. */
const SUB_LINES = new Set<PnlStatementLine>([
  "fixedExpenses",
  "emReflections",
  "holdingReflections",
  "depr",
]);

/** Bin USD, muhasebe parantezi; sıfır "–" (slayt gibi). */
function kUsd(v: number | null): { text: string; neg: boolean } {
  if (v === null) return { text: "", neg: false };
  const k = Math.round(v / 1000);
  if (k === 0) return { text: "–", neg: false };
  const body = formatNumber(Math.abs(k));
  return k < 0 ? { text: `(${body})`, neg: true } : { text: body, neg: false };
}

function tons(v: number | null): { text: string; neg: boolean } {
  if (v === null) return { text: "", neg: false };
  const r = Math.round(v);
  if (r === 0) return { text: "–", neg: false };
  return { text: formatNumber(r), neg: r < 0 };
}

function cellValue(line: PnlStatementLine, v: number | null) {
  return line === "volume" ? tons(v) : kUsd(v);
}

/** Pozitif hücrede görünmez parantez — hiza matematiksiz kalsın. */
function Num({ text, neg }: { text: string; neg: boolean }) {
  return (
    <>
      {text}
      {!neg && text && text !== "–" && (
        <span aria-hidden className="invisible select-none">
          )
        </span>
      )}
    </>
  );
}

type Col = { idx: 0 | 1 | 2 | 3 | 4 | 5; kind: string; period: string; divider?: boolean };

function useColumns(st: PnlStatement): Col[] {
  const { t } = useLocale();
  const fyLabel = `FY'${st.fy.slice(3)}`;
  const month = fyMonthLabelFromKey(st.monthKey);
  const cols: Col[] = [
    { idx: 0, kind: t("dash.pnl.stmt.actual"), period: month },
    { idx: 1, kind: t("dash.pnl.stmt.budget"), period: month },
    { idx: 2, kind: t("dash.pnl.stmt.actual"), period: `YTD ${fyLabel}`, divider: true },
    { idx: 3, kind: t("dash.pnl.stmt.budget"), period: `YTD ${fyLabel}` },
  ];
  if (st.nextMonthKey) {
    cols.push({
      idx: 4,
      kind: t("dash.pnl.stmt.budget"),
      period: fyMonthLabelFromKey(st.nextMonthKey),
      divider: true,
    });
  }
  cols.push({ idx: 5, kind: t("dash.pnl.stmt.budget"), period: fyLabel, divider: true });
  return cols;
}

const TH =
  "px-3 pt-2.5 pb-2 align-bottom whitespace-nowrap leading-[1.2] text-right " +
  "text-[0.625rem] font-bold uppercase tracking-[0.11em] text-brand " +
  "shadow-[inset_0_-1px_0_0_color-mix(in_oklab,var(--brand-via)_40%,transparent)]";

function HeadLabel({ col }: { col: Col }) {
  return (
    <>
      <span className="block">{col.kind}</span>
      <span className="block normal-case tracking-normal text-foreground/[0.55]">{col.period}</span>
    </>
  );
}

export function PnlStatementView({ statement }: { statement: PnlStatement }) {
  const { t, locale } = useLocale();
  const cols = useColumns(statement);
  const [openId, setOpenId] = React.useState<string | null>(null);
  const toggle = (id: string) => setOpenId((cur) => (cur === id ? null : id));

  const segLabel = (s: PnlStatementSegment) =>
    s.id === "EM Total" ? t("dash.pnl.stmt.combined") : s.name;

  return (
    <div className="max-w-[68.75rem]">
      <p className="mb-3 text-[0.71875rem] leading-snug text-foreground/[0.55]">
        {t("dash.pnl.stmt.lead")
          .replace("{month}", fyMonthLabelFromKey(statement.monthKey))
          .replace("{fy}", statement.fy)}
      </p>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-[0.78125rem] tabular-nums">
          <caption className="sr-only">
            {`${t("dash.pnl.view.statement")} — ${statement.fy}`}
          </caption>
          <thead>
            <tr>
              <th
                scope="col"
                lang={locale}
                className={cn(TH, "pl-4 text-left")}
              >
                <span className="block">{t("dash.pnl.stmt.segment")}</span>
                <span className="block normal-case tracking-normal text-foreground/[0.55]">
                  {t("dash.pnl.stmt.ebt")} · {t("dash.pnl.stmt.unit")}
                </span>
              </th>
              {cols.map((c) => (
                <th
                  key={c.idx}
                  scope="col"
                  lang={locale}
                  className={cn(TH, c.divider && "border-l border-[var(--plane-line)]")}
                >
                  <HeadLabel col={c} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {statement.segments.map((s) => {
              const open = openId === s.id;
              const ebt = s.values.ebt;
              const panelId = `pnl-stmt-${s.id.replace(/[^a-z0-9]/gi, "-")}`;
              const depth = s.parent ? 2 : s.id === "EM Total" ? 0 : 1;
              return (
                <React.Fragment key={s.id}>
                  <tr
                    onClick={() => toggle(s.id)}
                    className={cn(
                      "cursor-pointer border-t border-[var(--plane-line-soft)] first:border-t-0",
                      "[&>td]:transition-colors [&>td]:duration-100",
                      open ? "[&>td]:bg-[var(--plane-1)]" : "hover:[&>td]:bg-[var(--plane-1)]",
                      s.id === "EM Total" && "[&>td]:shadow-[inset_0_-1px_0_0_var(--plane-line)]",
                    )}
                  >
                    <td
                      className={cn(
                        "py-2 pr-3 text-left whitespace-nowrap",
                        depth === 0 && "pl-4 font-bold text-foreground",
                        depth === 1 && "pl-4 font-semibold text-foreground",
                        depth === 2 && "pl-10 text-foreground/[0.78]",
                        s.group && "font-bold",
                      )}
                    >
                      <button
                        type="button"
                        aria-expanded={open}
                        aria-controls={panelId}
                        onClick={(e) => {
                          // ⚠️ Satır da tıklanabilir; durdurulmazsa iki kez
                          // tetiklenir ve akordiyon açılıp hemen kapanır.
                          e.stopPropagation();
                          toggle(s.id);
                        }}
                        className="inline-flex items-center gap-2 rounded outline-none focus-visible:ring-2 focus-visible:ring-brand/40 [@media(pointer:coarse)]:min-h-9"
                      >
                        {open ? (
                          <ChevronDown className="size-4 shrink-0 text-foreground/[0.55]" aria-hidden />
                        ) : (
                          <ChevronRight className="size-4 shrink-0 text-foreground/[0.55]" aria-hidden />
                        )}
                        {segLabel(s)}
                      </button>
                    </td>
                    {cols.map((c) => {
                      const v = cellValue("ebt", ebt[c.idx]);
                      return (
                        <td
                          key={c.idx}
                          className={cn(
                            "px-3 py-2 text-right whitespace-nowrap",
                            c.divider && "border-l border-[var(--plane-line-soft)]",
                            v.neg ? "font-semibold text-pl-neg" : "font-semibold text-foreground",
                          )}
                        >
                          <Num {...v} />
                        </td>
                      );
                    })}
                  </tr>
                  {open && (
                    <tr id={panelId} className="fc-reveal">
                      <td colSpan={cols.length + 1} className="bg-[var(--plane-1)] px-3 pb-4 pt-1">
                        <StatementTable segment={s} label={segLabel(s)} cols={cols} />
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>

      <p className="mt-3 text-[0.6875rem] leading-snug text-foreground/[0.45]">
        {t("dash.pnl.stmt.note").replace("{source}", statement.source)}
      </p>
    </div>
  );
}

/** Bir segmentin tam P&L tablosu — slaydın satır düzeni. */
function StatementTable({
  segment,
  label,
  cols,
}: {
  segment: PnlStatementSegment;
  label: string;
  cols: Col[];
}) {
  const { t, locale } = useLocale();
  return (
    <div className="overflow-hidden rounded-lg bg-[var(--plane-0)] ring-1 ring-[var(--plane-line)]">
      <table className="w-full border-collapse text-[0.75rem] tabular-nums">
        <caption className="sr-only">{label}</caption>
        <thead>
          <tr>
            <th scope="col" lang={locale} className={cn(TH, "pl-3.5 text-left")}>
              {/* Segment adı ÖZEL AD — büyük harfe çevrilmez; TR'de
                  `uppercase` "TYRO … COMBİNED" yazıyordu. */}
              <span className="block normal-case tracking-normal text-[0.75rem]">{label}</span>
              <span className="block normal-case tracking-normal text-foreground/[0.55]">
                {t("dash.pnl.stmt.unit")}
              </span>
            </th>
            {cols.map((c) => (
              <th
                key={c.idx}
                scope="col"
                lang={locale}
                className={cn(TH, c.divider && "border-l border-[var(--plane-line)]")}
              >
                <HeadLabel col={c} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {PNL_STATEMENT_LINES.map(({ key, label: lineLabel }) => {
            const result = RESULT_LINES.has(key);
            const sub = SUB_LINES.has(key);
            const last = key === "ebt";
            return (
              <tr
                key={key}
                className={cn(
                  "border-t border-[var(--plane-line-soft)] first:border-t-0 hover:[&>td]:bg-[var(--plane-1)]",
                  last && "border-t-[var(--plane-line-strong)] [&>*]:bg-[var(--plane-2)]",
                )}
              >
                <th
                  scope="row"
                  className={cn(
                    "py-1.5 pr-3 text-left font-normal whitespace-nowrap",
                    sub ? "pl-7 italic text-foreground/[0.55]" : "pl-3.5 text-foreground/[0.78]",
                    result && "font-bold text-foreground",
                  )}
                >
                  {lineLabel}
                </th>
                {cols.map((c) => {
                  const v = cellValue(key, segment.values[key][c.idx]);
                  return (
                    <td
                      key={c.idx}
                      className={cn(
                        "px-3 py-1.5 text-right whitespace-nowrap",
                        c.divider && "border-l border-[var(--plane-line-soft)]",
                        sub ? "italic text-foreground/[0.55]" : "text-foreground/[0.78]",
                        result && "font-bold text-foreground",
                        v.neg && JUDGE_LINES.has(key) && "text-pl-neg",
                      )}
                    >
                      <Num {...v} />
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
