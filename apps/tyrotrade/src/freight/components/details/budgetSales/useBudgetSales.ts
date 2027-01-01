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

export function useBudgetSales(project: Project) {
  const lines = project.lines ?? [];
  const lineCurrency = lines[0]?.currency ?? project.currency ?? "USD";

  const { invoices, isFetching: invoicesFetching } = useProjectInvoices(
    project.projectNo
  );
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
  const expenseCompany = project.vesselPlan?.companyId ?? "";
  const expenseCodeList = React.useMemo(
    () => (project.costEstimateLines ?? []).map((l) => (l.code ?? "").trim()).filter(Boolean),
    [project.costEstimateLines]
  );
  useExpenseNames(expenseCompany, expenseCodeList);

  const tahminiExpenseLines = React.useMemo(
    () =>
      [...(project.costEstimateLines ?? [])].sort(
        (a, b) => Math.abs(b.totalUsd) - Math.abs(a.totalUsd)
      ),
    [project.costEstimateLines]
  );

  const estimated = selectEstimatedPnl(project);
  const tahminiSatisUsd = estimated.salesUsd;
  const tahminiAlimUsd = estimated.purchaseUsd;
  const tahminiGiderUsd = estimated.expenseUsd;

  const gerceklesenSalesLines = React.useMemo(() => realizedSalesLines(invoices), [invoices]);
  const gerceklesenSatisUsd = sumUsd(gerceklesenSalesLines);

  const gerceklesenPurchaseLines = React.useMemo(
    () => (project.projectNo ? realizedPurchaseLines(purchaseRows) : []),
    [project.projectNo, purchaseRows]
  );
  const gerceklesenAlimUsd = sumUsd(gerceklesenPurchaseLines);

  const expenseLineQuery = useProjectExpenseLines(project.projectNo);
  const realizedFetching =
    invoicesFetching || purchasesFetching || expenseLineQuery.isFetching;
  const gerceklesenExpenseLines = React.useMemo(
    () => realizedExpenseLines(expenseLineQuery.rows),
    [expenseLineQuery.rows]
  );
  const gerceklesenGiderUsd = sumUsd(gerceklesenExpenseLines);
  const isGiderNetCredit = gerceklesenGiderUsd < 0;

  const realized = pnlOf(gerceklesenSatisUsd, gerceklesenAlimUsd, gerceklesenGiderUsd);
  const tahminiKZ = estimated.pl;
  const gerceklesenKZ = realized.pl;
  const tahminiMargin = estimated.margin;
  const gerceklesenMargin = realized.margin;

  const empty =
    tahminiSatisUsd <= 0 &&
    tahminiAlimUsd <= 0 &&
    tahminiGiderUsd <= 0 &&
    gerceklesenSatisUsd <= 0 &&
    gerceklesenAlimUsd <= 0 &&
    gerceklesenGiderUsd <= 0;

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

export function identOf(orderLabel: string, orderNo?: string, invoiceNo?: string): string | undefined {
  const parts = [orderNo ? `${orderLabel}: ${orderNo}` : "", invoiceNo && invoiceNo !== orderNo ? invoiceNo : ""]
    .filter(Boolean)
    .join(" · ");
  return parts || undefined;
}
