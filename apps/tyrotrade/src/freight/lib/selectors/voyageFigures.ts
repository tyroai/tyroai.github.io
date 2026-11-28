import type { Project } from "@/freight/lib/dataverse/entities";
import { toUsdAtDate } from "@/freight/lib/finance/fxRates";
import { selectPurchaseTotal, selectSalesTotal } from "@/freight/lib/selectors/profitLoss";
import { selectEstimateTotal, selectFxDate } from "@/freight/lib/selectors/project";

/**
 * Sefer Takibi'nin ayrıntı kartlarındaki rakamlar: kargo (Emtia ve Satış), tahmini ve gerçekleşen
 * K&Z (Bütçe ve Satış), gerçekleşen gider (Gider Karşılaştırması). Kartların içinde hesaplanıyorlardı;
 * tyroEnergy Vessel Ops aynı rakamı gösterdiği için buraya taşındı. Kartlar da buradan okur, iki
 * yüzey ayrışamaz.
 */

type Row = Record<string, unknown>;

/* ─────────── Kargo ─────────── */

/** Navlun gider kodları: tahmini gider satırında birim navlun bunlardan okunur. */
export const FREIGHT_EXPENSE_CODES = ["730026", "721024"] as const;

export interface CommodityFigures {
  productName: string;
  /** Sefer tonajı; yoksa satırların toplamı. */
  tons: number;
  /** Ürün değeri (USD): net navlun tutarı, yoksa kargo değeri, yoksa satırların toplamı. */
  amountUsd: number;
  pricePerTon: number;
  /** Tahmini gider satırındaki birim navlun; yoksa 0. */
  freightPerTon: number;
  /** Birim navlunun okunduğu gider kodu; yoksa null. */
  freightCode: string | null;
}

export function selectCommodityFigures(project: Pick<Project, "lines" | "vesselPlan" | "costEstimateLines">): CommodityFigures {
  const vp = project.vesselPlan;
  const fallbackTons = project.lines.reduce((s, l) => s + l.quantityKg, 0) / 1000;
  const fallbackValueUsd = project.lines.reduce((s, l) => s + (l.quantityKg / 1000) * l.unitPrice, 0);
  const tons = vp?.voyageTotalTonnage && vp.voyageTotalTonnage > 0 ? vp.voyageTotalTonnage : fallbackTons;
  const amountUsd =
    vp?.netFreightAmount && vp.netFreightAmount > 0 ? vp.netFreightAmount : (vp?.cargoValueUsd ?? fallbackValueUsd);
  const freightLine = project.costEstimateLines
    ? FREIGHT_EXPENSE_CODES.map((code) => project.costEstimateLines!.find((l) => l.code === code)).find(Boolean)
    : undefined;
  return {
    productName: vp?.cargoProduct ?? project.lines[0]?.productName ?? "—",
    tons,
    amountUsd,
    pricePerTon: tons > 0 ? amountUsd / tons : 0,
    freightPerTon: freightLine?.unitPriceUsd ?? 0,
    freightCode: freightLine?.code ?? null,
  };
}

/* ─────────── K&Z ─────────── */

export interface Pnl {
  pl: number;
  /** Satışa oran (%); satış yoksa null. */
  margin: number | null;
}

export function pnlOf(salesUsd: number, purchaseUsd: number, expenseUsd: number): Pnl {
  const pl = salesUsd - purchaseUsd - expenseUsd;
  return { pl, margin: salesUsd > 0 ? (pl / salesUsd) * 100 : null };
}

export interface EstimatedPnl extends Pnl {
  salesUsd: number;
  purchaseUsd: number;
  expenseUsd: number;
}

/** Satır para birimi: ilk satırınki, yoksa projeninki. */
export function selectLineCurrency(project: Pick<Project, "lines" | "currency">): string {
  return project.lines?.[0]?.currency ?? project.currency ?? "USD";
}

/** Tahmini K&Z: kur sözleşme tarihine demirli (`selectFxDate`). */
export function selectEstimatedPnl(
  project: Pick<Project, "lines" | "currency" | "costEstimate" | "projectDate" | "operationPeriod">,
): EstimatedPnl {
  const cur = selectLineCurrency(project);
  const fxDate = selectFxDate(project);
  const salesUsd = toUsdAtDate(selectSalesTotal(project), cur, fxDate);
  const purchaseUsd = toUsdAtDate(selectPurchaseTotal(project), cur, fxDate);
  const expenseUsd = selectEstimateTotal(project);
  return { salesUsd, purchaseUsd, expenseUsd, ...pnlOf(salesUsd, purchaseUsd, expenseUsd) };
}

/* ─────────── Gerçekleşen satırlar ─────────── */

export interface RealizedTradeLine {
  label: string;
  orderNo: string;
  invoiceNo: string;
  tons: number;
  nativeAmount: number;
  nativeCurrency: string;
  totalUsd: number;
}

/** Fatura ya da alım satırı: her satır kendi para birimi ve fatura tarihiyle USD'ye çevrilir. */
function tradeLines(rows: readonly Row[], orderField: string): RealizedTradeLine[] {
  return rows
    .map((r) => {
      const amount = Number(r["mserp_lineamount"]);
      if (!Number.isFinite(amount) || amount === 0) return null;
      const cur = String(r["mserp_currencycode"] ?? "USD").trim().toUpperCase();
      const date = typeof r["mserp_invoicedate"] === "string" ? (r["mserp_invoicedate"] as string) : null;
      const qty = Number(r["mserp_qty"]);
      return {
        label: String(r["mserp_name"] ?? r["mserp_itemid"] ?? "—"),
        orderNo: String(r[orderField] ?? "").trim(),
        invoiceNo: String(r["mserp_invoiceid"] ?? "").trim(),
        tons: Number.isFinite(qty) ? qty / 1000 : 0,
        nativeAmount: amount,
        nativeCurrency: cur,
        totalUsd: toUsdAtDate(amount, cur, date),
      };
    })
    .filter((l): l is RealizedTradeLine => l !== null)
    .sort((a, b) => Math.abs(b.totalUsd) - Math.abs(a.totalUsd));
}

/** Satış faturaları (sipariş numarası `mserp_salesid`). */
export function realizedSalesLines(invoices: readonly Row[]): RealizedTradeLine[] {
  return tradeLines(invoices, "mserp_salesid");
}

/** Alım faturaları (sipariş numarası `mserp_purchid`). */
export function realizedPurchaseLines(rows: readonly Row[]): RealizedTradeLine[] {
  return tradeLines(rows, "mserp_purchid");
}

export interface RealizedExpenseLine {
  label: string;
  expenseId: string;
  expensenum: string;
  refExpenseId: string;
  /** İşaretli: eksi yansıtma (müşteri), artı gerçek gider (satıcı). */
  totalUsd: number;
  isReflection: boolean;
}

/**
 * Gerçekleşen gider satırları: `useProjectExpenseLines` zincirinin `mserp_amountcur_usd`
 * değeri, işaretiyle. Sıfır ve sayı olmayan satır düşer; en büyük tutar başta.
 */
export function realizedExpenseLines(rows: readonly Row[]): RealizedExpenseLine[] {
  return rows
    .map((r) => {
      const rawUsd = r["mserp_amountcur_usd"];
      if (rawUsd === undefined || rawUsd === null || !Number.isFinite(Number(rawUsd))) return null;
      const amount = Number(rawUsd);
      if (amount === 0) return null;
      const description = String(r["mserp_description"] ?? "").trim();
      const expenseId = String(r["mserp_expenseid"] ?? "").trim();
      const expensenum = String(r["mserp_expensenum"] ?? "").trim();
      const refExpenseId = String(r["mserp_refexpenseid"] ?? "").trim();
      return {
        label: refExpenseId || description || expenseId || expensenum || "—",
        expenseId,
        expensenum,
        refExpenseId,
        totalUsd: amount,
        isReflection: amount < 0,
      };
    })
    .filter((l): l is RealizedExpenseLine => l !== null)
    .sort((a, b) => Math.abs(b.totalUsd) - Math.abs(a.totalUsd));
}

export function sumUsd(lines: readonly { totalUsd: number }[]): number {
  return lines.reduce((s, l) => s + l.totalUsd, 0);
}
