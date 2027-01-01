
export interface RealizedPnlSegment {
  segment: string;
  qtyTons: number;
  revenueUsd: number;
  plUsd: number;
  fixCostUsd: number;
  ebitdaUsd: number;
  netPlUsd: number;
}

export interface RealizedPnlMonth {
  monthKey: string;
  qtyTons: number;
  revenueUsd: number;
  plUsd: number;
  fixCostUsd: number;
  ebitdaUsd: number;
  tradeBudgetUsd: number;
  netPlUsd: number | null;
  segments: RealizedPnlSegment[] | null;
}

export interface BudgetPnlSegment {
  segment: string;
  budgetAmountUsd: number;
  budgetQtyTons: number;
  netPlUsd: number;
}

export interface BudgetPnlMonth {
  monthKey: string;
  budgetAmountUsd: number;
  budgetQtyTons: number;
  netPlUsd: number;
  segments: BudgetPnlSegment[] | null;
}

export interface PnlSegmentGroup {
  parent: string;
  children: string[];
}

export interface PnlExportYear {
  fy: string;
  realized: RealizedPnlMonth[];
  budget: BudgetPnlMonth[] | null;
  segmentGroups: PnlSegmentGroup[] | null;
}
