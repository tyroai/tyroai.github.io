export type DeliveryMode = "Gemi" | "Kara" | "Konteyner";
export type Incoterm = "FOB" | "CIF" | "CFR" | "DAP" | "EXW" | "DDP";
export type VesselStatus =
  | "To Be Nominated"
  | "Nominated"
  | "Commenced"
  | "Completed"
  | "Closed"
  | "Cancelled"
  | string;
export type ProjectStatus = "Açık" | "Kapalı" | string;

export type TransportMode = "sea" | "road";

export const transportModeFor = (m: DeliveryMode): TransportMode =>
  m === "Gemi" || m === "Konteyner" ? "sea" : "road";

export interface Port {
  name: string;
  country: string;
  lon: number;
  lat: number;
}

export interface Waypoint {
  lon: number;
  lat: number;
  name?: string;
}

export interface VesselMilestones {
  lpEta: string | null;
  lpNorAccepted: string | null;
  lpSd: string | null;
  lpEd: string | null;
  blDate: string | null;
  dpEta: string | null;
  dpNorAccepted: string | null;
  dpSd: string | null;
  dpEd: string | null;
}

export interface VesselPlan {
  rowId?: string | null;
  vesselName: string;
  imoNumber?: string | null;
  fixtureId: string;
  voyage: number;
  vesselStatus?: VesselStatus;
  operationStatus: string;
  supplier: string;
  buyer: string;
  cargoProduct: string;
  voyageTotalTonnage: number;
  actualQuantity: number;
  cargoValueUsd?: number;
  loadingPort: Port;
  dischargePort: Port;
  dischargeStops?: Port[];
  waypoints?: Waypoint[];
  milestones: VesselMilestones;
  heroImageUrl?: string;
  description?: string | null;
  demurrage?: VesselDemurrageNotes;
  companyId?: string | null;
  deliveryTerm?: string | null;
  paymentTerm?: string | null;
  paymentSchedule?: string | null;
  voyageType?: string | null;
  paymentStatus?: string | null;
  netFreightAmount?: number;
  loadingDays?: number | null;
  evacuationDays?: number | null;
  transferDays?: number | null;
}

export interface VesselDemurrageNotes {
  loadingDescription?: string | null;
  dischargeDescription?: string | null;
}

export interface ProjectLine {
  itemCode: string;
  productName: string;
  quantityKg: number;
  unit: string;
  unitPrice: number;
  purchasePrice?: number;
  currency: string;
  level1: string;
  level2: string;
  level3: string;
  qualityClass: string;
}

export interface CostEstimate {
  freightUsd: number;
  insuranceUsd: number;
  dutiesUsd: number;
  otherUsd: number;
  totalUsd: number;
}

export interface CostEstimateLine {
  name: string;
  code?: string;
  description?: string;
  unitPriceUsd: number;
  tons: number;
  totalUsd: number;
}

export interface ActualCost {
  bookedUsd: number;
  invoicedUsd: number;
  paidUsd: number;
}

export interface Project {
  projectNo: string;
  projectName: string;
  projectGroup: string;
  traderNo: string;
  mainTraderNo: string;
  customerAccount?: string | null;
  description?: string | null;
  currency: "USD" | "EUR" | "TRY";
  tradeType: string;
  segment?: string | null;
  deliveryMode: DeliveryMode;
  incoterm: Incoterm;
  status: ProjectStatus;
  workflowStatus: string;
  projectDate: string;
  organic?: boolean | null;
  transactionDirection?: string | null;
  operationPeriod?: string | null;
  vesselPlan?: VesselPlan;
  lines: ProjectLine[];
  costEstimate?: CostEstimate;
  costEstimateLines?: CostEstimateLine[];
  actualCost?: ActualCost;
  salesActualUsd?: number;
  salesActualByCurrency?: Record<string, number>;
  salesActualInvoiceCount?: number;
  salesActualQtyTons?: number;
  purchaseActualUsd?: number;
  purchaseActualByCurrency?: Record<string, number>;
  segmentBudgets?: SegmentBudgetYearSummary[];
  segmentBudgetsByMonth?: SegmentBudgetMonthSummary[];
}

export interface SegmentBudgetYearSummary {
  year: number;
  totalAmount: number;
  totalQty: number;
}

export interface SegmentBudgetMonthSummary {
  year: number;
  month: number;
  totalAmount: number;
  totalQty: number;
}

export const isSea = (p: Project) => transportModeFor(p.deliveryMode) === "sea";
export const isRoad = (p: Project) => transportModeFor(p.deliveryMode) === "road";


export type ProjectFull = Project;

export type ProjectHeader = Omit<
  Project,
  "lines" | "costEstimate" | "actualCost"
> & {
  lines?: never;
  costEstimate?: never;
  actualCost?: never;
};
