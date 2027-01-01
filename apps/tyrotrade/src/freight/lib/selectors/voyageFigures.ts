import type { Project } from "@/freight/lib/dataverse/entities";
import { toUsdAtDate } from "@/freight/lib/finance/fxRates";
import { selectPurchaseTotal, selectSalesTotal } from "@/freight/lib/selectors/profitLoss";
import { selectEstimateTotal, selectFxDate } from "@/freight/lib/selectors/project";


type Row = Record<string, unknown>;


import { FREIGHT_EXPENSE_CODES } from "@/lib/fixtures/world";
export { FREIGHT_EXPENSE_CODES };

export interface CommodityFigures {
  productName: string;
  tons: number;
  amountUsd: number;
  pricePerTon: number;
  freightPerTon: number;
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


export interface Pnl {
  pl: number;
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

export function selectLineCurrency(project: Pick<Project, "lines" | "currency">): string {
  return project.lines?.[0]?.currency ?? project.currency ?? "USD";
}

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


export interface RealizedTradeLine {
  label: string;
  orderNo: string;
  invoiceNo: string;
  tons: number;
  nativeAmount: number;
  nativeCurrency: string;
  totalUsd: number;
}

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

export function realizedSalesLines(invoices: readonly Row[]): RealizedTradeLine[] {
  return tradeLines(invoices, "mserp_salesid");
}

export function realizedPurchaseLines(rows: readonly Row[]): RealizedTradeLine[] {
  return tradeLines(rows, "mserp_purchid");
}

export interface RealizedExpenseLine {
  label: string;
  expenseId: string;
  expensenum: string;
  refExpenseId: string;
  totalUsd: number;
  isReflection: boolean;
}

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
