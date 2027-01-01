import type { Project, ProjectFull } from "@/freight/lib/dataverse/entities";
import { describeProgress } from "@/freight/lib/routing/progress";



export function selectExecutionDate(
  p: Pick<Project, "operationPeriod" | "projectDate">
): string {
  return p.operationPeriod || p.projectDate || "";
}

export function selectFxDate(
  p: Pick<Project, "operationPeriod" | "projectDate">
): string {
  return p.projectDate || p.operationPeriod || "";
}


export function hasUsableShipPlan(p: Pick<Project, "vesselPlan">): boolean {
  const vp = p.vesselPlan;
  if (!vp) return false;
  const name = (vp.vesselName ?? "").trim();
  if (!name || name === "—") return false;
  const lp = vp.loadingPort;
  const dp = vp.dischargePort;
  if (!lp || !dp) return false;
  if (lp.lat === 0 && lp.lon === 0) return false;
  if (dp.lat === 0 && dp.lon === 0) return false;
  return true;
}


export function selectTotalKg(p: Pick<Project, "lines">): number {
  return p.lines.reduce((sum, l) => sum + l.quantityKg, 0);
}

export function selectTotalTons(p: Pick<Project, "lines">): number {
  return selectTotalKg(p) / 1000;
}


export function selectCargoValueUsd(p: Pick<Project, "vesselPlan" | "lines">): number {
  if (p.vesselPlan?.cargoValueUsd) return p.vesselPlan.cargoValueUsd;
  return p.lines.reduce(
    (sum, l) => sum + (l.quantityKg / 1000) * l.unitPrice,
    0
  );
}


export function selectEstimateTotal(p: Pick<Project, "costEstimate">): number {
  return p.costEstimate?.totalUsd ?? 0;
}

export function selectActualBooked(p: Pick<Project, "actualCost">): number {
  return p.actualCost?.bookedUsd ?? 0;
}

export function selectVariance(
  p: Pick<Project, "costEstimate" | "actualCost">
): number {
  return selectEstimateTotal(p) - selectActualBooked(p);
}

export function selectVariancePct(
  p: Pick<Project, "costEstimate" | "actualCost">
): number {
  const est = selectEstimateTotal(p);
  if (est <= 0) return 0;
  return (selectVariance(p) / est) * 100;
}

export function selectBudgetUseRatio(
  p: Pick<Project, "costEstimate" | "actualCost">
): number {
  const est = selectEstimateTotal(p);
  if (est <= 0) return 0;
  return Math.min(1, selectActualBooked(p) / est);
}


export type RouteStage =
  | "pre-loading"
  | "at-loading-port"
  | "loading"
  | "in-transit"
  | "at-discharge-port"
  | "discharged";

export function selectStage(
  p: Pick<Project, "vesselPlan">,
  now: Date = new Date()
): RouteStage | null {
  const vp = p.vesselPlan;
  if (!vp) return null;
  return describeProgress(vp.milestones, vp.vesselStatus, now).stage;
}

export function selectProgress(
  p: Pick<Project, "vesselPlan">,
  now: Date = new Date()
): number | null {
  const vp = p.vesselPlan;
  if (!vp) return null;
  return describeProgress(vp.milestones, vp.vesselStatus, now).progress;
}


export interface RouteSummary {
  loadingPortName: string;
  dischargePortName: string;
  vesselName?: string;
}

export function selectRoute(p: Pick<ProjectFull, "vesselPlan">): RouteSummary | null {
  const vp = p.vesselPlan;
  if (!vp) return null;
  return {
    loadingPortName: vp.loadingPort.name,
    dischargePortName: vp.dischargePort.name,
    vesselName: vp.vesselName,
  };
}

export function selectVesselName(p: Pick<Project, "vesselPlan">): string | null {
  const raw = (p.vesselPlan?.vesselName ?? "").trim();
  if (!raw) return null;
  if (raw === "—") return null;
  if (/^\d[\d\s,.]*$/.test(raw)) return null;
  return raw;
}


export function selectDaysToDischargeEta(
  p: Pick<Project, "vesselPlan">,
  now: Date = new Date()
): number | null {
  const dpEta = p.vesselPlan?.milestones.dpEta;
  if (!dpEta) return null;
  const eta = new Date(dpEta);
  return Math.ceil((eta.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}


export function selectTransitDays(
  p: Pick<Project, "vesselPlan">
): number | null {
  const ms = p.vesselPlan?.milestones;
  if (!ms?.lpEd || !ms.dpNorAccepted) return null;
  const start = new Date(ms.lpEd).getTime();
  const end = new Date(ms.dpNorAccepted).getTime();
  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start)
    return null;
  return Math.round((end - start) / 86_400_000);
}
