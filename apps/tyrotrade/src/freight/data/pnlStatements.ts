// Sunumun segment bazlı K&Z tablosunun ("COMBINED P&L / YTD" slaydı) TİPLERİ ve satır düzeni.
// Rakamlar Dataverse'te (`tyro_TradePnlStatementLine`, tyro ortamı); okuma `src/freight/lib/pnl/pnlStore.ts`.
// Tutarlar TAM USD, hacim ton.

export type PnlStatementLine =
  | "volume"
  | "netRevenue"
  | "cogs"
  | "grossProfit"
  | "variableCosts"
  | "contributionMargin"
  | "totalFixed"
  | "fixedExpenses"
  | "emReflections"
  | "holdingReflections"
  | "depr"
  | "ebit"
  | "depreciationPlus"
  | "ebitda"
  | "financeIncome"
  | "fxGain"
  | "otherIncome"
  | "ebt";

/** Satır sırası ve ekrandaki adı — slaydın kendi yazımı, ÇEVRİLMEZ. */
export const PNL_STATEMENT_LINES: { key: PnlStatementLine; label: string }[] = [
  { key: "volume", label: "Volume (Ton)" },
  { key: "netRevenue", label: "NET REVENUE" },
  { key: "cogs", label: "COGS" },
  { key: "grossProfit", label: "GROSS PROFIT" },
  { key: "variableCosts", label: "Variable Costs" },
  { key: "contributionMargin", label: "CONTRIBUTION MARGIN" },
  { key: "totalFixed", label: "Total Fixed Expenses" },
  { key: "fixedExpenses", label: "Fixed Expenses" },
  { key: "emReflections", label: "EM Reflections" },
  { key: "holdingReflections", label: "Holding Reflections" },
  { key: "depr", label: "Depr." },
  { key: "ebit", label: "EBIT" },
  { key: "depreciationPlus", label: "Depreciation (+)" },
  { key: "ebitda", label: "EBITDA" },
  { key: "financeIncome", label: "Finance Income / (Expenses)" },
  { key: "fxGain", label: "FX Gain/(Loss)" },
  { key: "otherIncome", label: "Other Income / (Expenses)" },
  { key: "ebt", label: "Earning Before Tax" },
];

/**
 * Kolon sırası: Actual ay · Budget ay · Actual YTD · Budget YTD ·
 * Budget sonraki ay · Budget FY. Sonraki ay yoksa (mali yılın son ayı)
 * o hücre `null`.
 */
export type PnlStatementValues = [number, number, number, number, number | null, number];

export interface PnlStatementSegment {
  /** Ara toplam `<ad>#group`; konsolide `EM Total`. */
  id: string;
  /** Sunumdaki adıyla, çevrilmeden. */
  name: string;
  /** Ara toplamın çocuğuysa onun `id`si. */
  parent: string | null;
  /** Ara toplam mı — değerleri çocuklarının toplamı (script sınıyor). */
  group: boolean;
  values: Record<PnlStatementLine, PnlStatementValues>;
}

export interface PnlStatement {
  fy: string;
  /** Raporun ayı ('YYYY-MM') — YTD bu ayın sonuna kadar. */
  monthKey: string;
  nextMonthKey: string | null;
  source: string;
  /** İlk kayıt konsolide (`EM Total`), sonra sunumun kolon sırası. */
  segments: PnlStatementSegment[];
}
