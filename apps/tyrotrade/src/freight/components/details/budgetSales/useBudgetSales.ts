import * as React from "react";
import { TrendingUp, TrendingDown, Minus } from "@/freight/icons";
import { TONE_PL, TONE_EXPENSE, TONE_FORECAST } from "../AccentIconBadge";
import { formatCurrency, formatNumber } from "@/freight/lib/format";
import {
  pnlOf,
  realizedExpenseLines,
  realizedPurchaseLines,
  realizedSalesLines,
  selectEstimatedPnl,
  sumUsd,
} from "@/freight/lib/selectors/voyageFigures";
import { useProjectInvoices } from "@/freight/hooks/useProjectInvoices";
import { useProjectExpenseLines } from "@/freight/hooks/useProjectExpenseLines";
import { useProjectPurchases } from "@/freight/hooks/useProjectPurchases";
import { useExpenseNames } from "@/freight/hooks/useExpenseNames";
import type { Project } from "@/freight/lib/dataverse/entities";

export type Tone = "positive" | "negative" | "neutral";

/**
 * Gerçekleşen K&Z kartının ve döküm çekmecesinin verisi: tahmini ve gerçekleşen satış, alım ve
 * gider satırları ile iki K&Z. Kart (`BudgetSalesCard`), çekmece (`BudgetSalesSheet`) ve tyroEnergy
 * sefer dosyası aynı kancayı çağırır; sorgular önbellekte ortak, rakam tek yerde hesaplanır.
 */
export function useBudgetSales(project: Project) {
  const lines = project.lines ?? [];
  const lineCurrency = lines[0]?.currency ?? project.currency ?? "USD";

  /* ─────────── Invoice item label lookup (shared helper) ───────────
   * Project lines carry only the F&O item code (no Turkish product
   * name). Customer invoices DO carry a `mserp_name` per item, so
   * build a code→name map from invoices to enrich the estimate
   * line breakdown — same trick ProfitLossCard uses. */
  const { invoices, isFetching: invoicesFetching } = useProjectInvoices(
    project.projectNo
  );
  // Realised purchases — on-demand fetch (master cache retired for
  // quota reasons). Returns rows filtered to this project's FK +
  // financing-order rows already stripped. The useMemo below reads
  // from `purchaseRows` directly instead of `readCache(...)`.
  const { rows: purchaseRows, isFetching: purchasesFetching } =
    useProjectPurchases(project.projectNo);
  const productNameByCode = React.useMemo(() => {
    const map = new Map<string, string>();
    for (const inv of invoices) {
      const code = String(inv["mserp_itemid"] ?? "").trim();
      const name = String(inv["mserp_name"] ?? "").trim();
      if (!code || !name) continue;
      if (!map.has(code)) map.set(code, name);
    }
    return map;
  }, [invoices]);
  const labelFor = React.useCallback(
    (code: string) => productNameByCode.get(code) ?? code,
    [productNameByCode]
  );

  /* ─────────── Estimate line breakdowns ───────────
     Each breakdown is sorted by `Math.abs(amount)` desc so the
     biggest-impact items lead when the user expands the row.
     Stable across rerenders because the input arrays don't reshuffle
     between fetches. */
  const tahminiSalesLines = React.useMemo(
    () =>
      lines
        .filter((l) => l.unitPrice > 0 && l.quantityKg > 0)
        .map((l) => ({
          label: labelFor(l.itemCode),
          tons: l.quantityKg / 1000,
          price: l.unitPrice,
          totalNative: (l.quantityKg / 1000) * l.unitPrice,
        }))
        .sort((a, b) => Math.abs(b.totalNative) - Math.abs(a.totalNative)),
    [lines, labelFor]
  );
  const tahminiPurchaseLines = React.useMemo(
    () =>
      lines
        .filter((l) => (l.purchasePrice ?? 0) > 0 && l.quantityKg > 0)
        .map((l) => ({
          label: labelFor(l.itemCode),
          tons: l.quantityKg / 1000,
          price: l.purchasePrice ?? 0,
          totalNative: (l.quantityKg / 1000) * (l.purchasePrice ?? 0),
        }))
        .sort((a, b) => Math.abs(b.totalNative) - Math.abs(a.totalNative)),
    [lines, labelFor]
  );
  // Masraf kodunun ADI ayrı tabloda; tahmini satırlar yalnızca kodu taşıyor.
  // Şirket projeden gelir — gider satırında şirket alanı yok.
  const expenseCompany = project.vesselPlan?.companyId ?? "";
  const expenseCodeList = React.useMemo(
    () => (project.costEstimateLines ?? []).map((l) => (l.code ?? "").trim()).filter(Boolean),
    [project.costEstimateLines]
  );
  // Dönüş yakalanmıyor: etiketler `useMemo` içinde değil, JSX'te
  // hesaplanıyor. Arama bitince kanca kendi durumunu değiştiriyor, bileşen
  // yeniden çiziliyor ve etiketler kendiliğinden tazeleniyor.
  useExpenseNames(expenseCompany, expenseCodeList);

  const tahminiExpenseLines = React.useMemo(
    () =>
      [...(project.costEstimateLines ?? [])].sort(
        (a, b) => Math.abs(b.totalUsd) - Math.abs(a.totalUsd)
      ),
    [project.costEstimateLines]
  );

  /* ─────────── Estimate totals (USD-equivalent at contract date) ───────────
   * Kur SÖZLEŞME tarihine demirli (bkz. `selectFxDate`). Mali yıl filtresi
   * hâlâ operasyon periyodunu kullanıyor — ikisi farklı sorular ve bilerek
   * ayrı. Composer'daki gerçekleşen dönüşümler de aynı demiri kullanıyor,
   * yani sağ ray ile yönetici kartları aynı kuru görüyor. */
  const estimated = selectEstimatedPnl(project);
  const tahminiSatisUsd = estimated.salesUsd;
  const tahminiAlimUsd = estimated.purchaseUsd;
  const tahminiGiderUsd = estimated.expenseUsd;

  /* ─────────── Realized line breakdowns ─────────── */
  // Sales — invoices carry per-line currency + invoice date, so
  // FX-convert each row before summing. Filter zero-amount rows so
  // the breakdown count reflects substantive postings only.
  const gerceklesenSalesLines = React.useMemo(() => realizedSalesLines(invoices), [invoices]);
  const gerceklesenSatisUsd = sumUsd(gerceklesenSalesLines);

  // Realised purchases — fed by `useProjectPurchases` (on-demand
  // fetch via `purchaseRows`). Rows already scoped to this project's
  // FK + financing-order rows stripped, so we just map → format here.
  // FX-to-USD at each row's `mserp_invoicedate` (same treatment as
  // realised sales).
  const gerceklesenPurchaseLines = React.useMemo(
    () => (project.projectNo ? realizedPurchaseLines(purchaseRows) : []),
    [project.projectNo, purchaseRows]
  );
  const gerceklesenAlimUsd = sumUsd(gerceklesenPurchaseLines);

  // Expense — 3-step chain via `useProjectExpenseLines` (inventdimb
  // → dist → expense-line + refmap + header FX/accounttype join).
  // The enriched rows carry `mserp_amountcur_usd` — a SIGNED USD
  // amount:
  //    +amount when header.accounttype = Vendor (real cost)
  //    −amount when header.accounttype = Customer (reflection,
  //              billed back to the customer so it nets the cost)
  // Tax / FX-adjustment codes (KDV, Damga Vergisi, Fiyat Farkları,
  // …) are dropped inside the hook via EXCLUDED_EXPENSE_IDS. Lines
  // with no Vendor/Customer classification (e.g. General accounting
  // manual journals, or header chunks that failed) are also dropped
  // there. By the time rows reach this component every entry has a
  // sign that's safe to sum.
  const expenseLineQuery = useProjectExpenseLines(project.projectNo);
  // Loading flag — all three realized-side hooks fetch on
  // `projectNo` change. While ANY of them is in flight we render
  // shimmer placeholders on the realized rows (skeleton from option
  // A) + a soft dim overlay on the headline footer (option B's
  // gentle "loading" cue).
  const realizedFetching =
    invoicesFetching || purchasesFetching || expenseLineQuery.isFetching;
  const gerceklesenExpenseLines = React.useMemo(
    () => realizedExpenseLines(expenseLineQuery.rows),
    [expenseLineQuery.rows]
  );
  // Signed sum: Vendor adds, Customer (reflection) subtracts. A
  // perfectly-matched reflection pair nets to zero here, mirroring
  // the F&O native report.
  const gerceklesenGiderUsd = sumUsd(gerceklesenExpenseLines);
  // When net result is negative (reflections outweigh raw costs)
  // we render the headline as "+$X" green; otherwise the usual
  // "−$X" red. Same convention applies per-line below.
  const isGiderNetCredit = gerceklesenGiderUsd < 0;

  /* ─────────── P&L resolutions ─────────── */
  const realized = pnlOf(gerceklesenSatisUsd, gerceklesenAlimUsd, gerceklesenGiderUsd);
  const tahminiKZ = estimated.pl;
  const gerceklesenKZ = realized.pl;
  const tahminiMargin = estimated.margin;
  const gerceklesenMargin = realized.margin;

  // Hiçbir tarafta anlamlı rakam yoksa kart kendini gizler.
  const empty =
    tahminiSatisUsd <= 0 &&
    tahminiAlimUsd <= 0 &&
    tahminiGiderUsd <= 0 &&
    gerceklesenSatisUsd <= 0 &&
    gerceklesenAlimUsd <= 0 &&
    gerceklesenGiderUsd <= 0;

  /* ─────────── Header tone — driven by Realized K&Z ─────────── */
  const realizedTone: Tone =
    gerceklesenSatisUsd === 0 &&
    gerceklesenAlimUsd === 0 &&
    gerceklesenGiderUsd === 0
      ? "neutral"
      : gerceklesenKZ > 0
        ? "positive"
        : gerceklesenKZ < 0
          ? "negative"
          : "neutral";
  const Icon =
    realizedTone === "positive"
      ? TrendingUp
      : realizedTone === "negative"
        ? TrendingDown
        : Minus;
  // Icon-pill background follows the tone too:
  //   positive (profit)   → emerald TONE_PL  (no change)
  //   negative (loss)     → rose TONE_EXPENSE (was emerald — misleading)
  //   neutral / no data   → TONE_FORECAST (matches the now-removed
  //                         Expected P&L card so neutral surfaces
  //                         keep the same chrome)
  const iconTone =
    realizedTone === "positive"
      ? TONE_PL
      : realizedTone === "negative"
        ? TONE_EXPENSE
        : TONE_FORECAST;

  return {
    lineCurrency,
    expenseCompany,
    tahminiSalesLines,
    tahminiPurchaseLines,
    tahminiExpenseLines,
    tahminiSatisUsd,
    tahminiAlimUsd,
    tahminiGiderUsd,
    gerceklesenSalesLines,
    gerceklesenPurchaseLines,
    gerceklesenExpenseLines,
    gerceklesenSatisUsd,
    gerceklesenAlimUsd,
    gerceklesenGiderUsd,
    isGiderNetCredit,
    tahminiKZ,
    gerceklesenKZ,
    tahminiMargin,
    gerceklesenMargin,
    invoicesFetching,
    purchasesFetching,
    expenseFetching: expenseLineQuery.isFetching,
    realizedFetching,
    empty,
    Icon,
    iconTone,
  };
}

/**
 * Pretty-print the per-line subtitle for a realized invoice/purchase
 * row: "X t · $Y" when both quantity and a different native currency
 * are usable, otherwise falls back to whichever piece is meaningful.
 * Hides redundancy — we don't repeat USD when totals are already in
 * USD on the right side.
 */
export function subForRealizedLine(l: {
  tons: number;
  nativeAmount: number;
  nativeCurrency: string;
}): string {
  const tonsPart =
    Number.isFinite(l.tons) && l.tons > 0
      ? `${formatNumber(l.tons, 0)} t`
      : "";
  const nativePart =
    l.nativeCurrency && l.nativeCurrency !== "USD"
      ? formatCurrency(l.nativeAmount, l.nativeCurrency)
      : "";
  if (tonsPart && nativePart) return `${tonsPart} · ${nativePart}`;
  return tonsPart || nativePart;
}

/** Satırın kimlik satırı: "Sipariş: SO-123 · Fatura: INV-9" — boş olanlar
 *  düşer, ikisi de yoksa hiç çizilmez. */
export function identOf(orderLabel: string, orderNo?: string, invoiceNo?: string): string | undefined {
  const parts = [orderNo ? `${orderLabel}: ${orderNo}` : "", invoiceNo && invoiceNo !== orderNo ? invoiceNo : ""]
    .filter(Boolean)
    .join(" · ");
  return parts || undefined;
}
