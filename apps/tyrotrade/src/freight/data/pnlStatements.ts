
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

export type PnlStatementValues = [number, number, number, number, number | null, number];

export interface PnlStatementSegment {
  id: string;
  name: string;
  parent: string | null;
  group: boolean;
  values: Record<PnlStatementLine, PnlStatementValues>;
}

export interface PnlStatement {
  fy: string;
  monthKey: string;
  nextMonthKey: string | null;
  source: string;
  segments: PnlStatementSegment[];
}
