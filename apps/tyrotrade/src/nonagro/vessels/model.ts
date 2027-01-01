import { foldTr } from "@/freight/components/fixed-costs/columns";
import type { Project } from "@/freight/lib/dataverse/entities";
import { decodePaymentStatus, type PaymentInfo } from "@/freight/lib/paymentStatus";
import { describeProgress } from "@/freight/lib/routing/progress";
import { isPaymentPending } from "@/freight/lib/selectors/overview";
import { selectVesselName } from "@/freight/lib/selectors/project";
import {
  selectCommodityFigures,
  selectEstimatedPnl,
  type CommodityFigures,
  type EstimatedPnl,
} from "@/freight/lib/selectors/voyageFigures";
import { vesselFromProjectName } from "@/freight/lib/vesselLabel";
import { erpStatusOf, type ErpStatus } from "./erpStatus";
import type { VesselExposure } from "@/nonagro/overview/model";


export type Stage = "load" | "transit" | "disch" | "tbn";
export const STAGES: readonly Stage[] = ["load", "transit", "disch", "tbn"];
export const PROGRESS_ORDER: readonly Stage[] = ["disch", "transit", "load", "tbn"];

export const STEPS = ["lpEta", "lpNorAccepted", "lpSd", "lpEd", "blDate", "dpEta", "dpNorAccepted", "dpSd", "dpEd"] as const;
export const STEP_LABELS = ["LP-ETA", "LP-NOR", "LP-SD", "LP-ED", "BL", "DP-ETA", "DP-NOR", "DP-SD", "DP-ED"] as const;

export interface Exposure {
  demUsd: number;
  detUsd: number;
  payUsd: number;
  totalUsd: number;
}

export interface Voyage {
  no: string;
  project: Project;
  vessel: string | null;
  segment: string;
  title: string;
  from: string;
  fromCountry: string;
  to: string;
  toCountry: string;
  stage: Stage;
  erp: ErpStatus;
  progress: number;
  dates: (string | null)[];
  eta: string | null;
  cargo: CommodityFigures;
  est: EstimatedPnl;
  payment: PaymentInfo;
  pending: boolean;
  exposure: Exposure | null;
}

export function isoDay(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function dayOf(iso: string | null | undefined): string | null {
  if (!iso) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : isoDay(d);
}

const DAY_MS = 864e5;
export function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / DAY_MS);
}
export function addDays(iso: string, n: number): string {
  return new Date(Date.parse(`${iso}T00:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);
}

export function stageOf(project: Pick<Project, "vesselPlan">, now: Date): { stage: Stage; progress: number } {
  const vp = project.vesselPlan;
  if (!vp || vp.vesselStatus === "To Be Nominated") return { stage: "tbn", progress: 0 };
  const { stage, progress } = describeProgress(vp.milestones, vp.vesselStatus, now);
  if (stage === "in-transit") return { stage: "transit", progress };
  if (stage === "at-discharge-port" || stage === "discharged") return { stage: "disch", progress };
  return { stage: "load", progress };
}

export function vesselNameOf(project: Pick<Project, "vesselPlan" | "projectName">): string | null {
  return selectVesselName(project) || vesselFromProjectName(project.projectName) || null;
}

export function buildVoyages(
  projects: readonly Project[],
  exposure: readonly VesselExposure[],
  tracked: (p: Project) => boolean,
  now: Date,
): Voyage[] {
  const byNo = new Map(exposure.map((e) => [e.projectNo, e]));
  return projects.map((p) => {
    const vp = p.vesselPlan;
    const { stage, progress } = stageOf(p, now);
    const e = byNo.get(p.projectNo);
    const raw = vp?.paymentStatus ?? null;
    return {
      no: p.projectNo,
      project: p,
      vessel: vesselNameOf(p),
      segment: (p.segment ?? "").trim(),
      title: p.projectName,
      from: vp?.loadingPort.name ?? "—",
      fromCountry: vp?.loadingPort.country ?? "",
      to: vp?.dischargePort.name ?? "—",
      toCountry: vp?.dischargePort.country ?? "",
      stage,
      erp: erpStatusOf(p),
      progress,
      dates: STEPS.map((k) => dayOf(vp?.milestones[k])),
      eta: dayOf(vp?.milestones.dpEta),
      cargo: selectCommodityFigures(p),
      est: selectEstimatedPnl(p),
      payment: decodePaymentStatus(raw),
      pending: isPaymentPending(raw),
      exposure: tracked(p)
        ? { demUsd: e?.demUsd ?? 0, detUsd: e?.detUsd ?? 0, payUsd: e?.payUsd ?? 0, totalUsd: e?.totalUsd ?? 0 }
        : null,
    };
  });
}

export function stepNow(v: Pick<Voyage, "dates">, today: string): number {
  let k = -1;
  v.dates.forEach((d, i) => {
    if (d && d <= today) k = i;
  });
  return k;
}

export function waitDays(v: Pick<Voyage, "stage" | "eta" | "dates">, today: string): number {
  if (v.stage !== "disch" || !v.eta || v.eta >= today || v.dates[7]) return 0;
  return daysBetween(v.eta, today);
}

export function daysToEta(v: Pick<Voyage, "eta">, today: string): number | null {
  return v.eta ? daysBetween(today, v.eta) : null;
}


export type ReasonKey = "dem" | "wait" | "unpaid" | "pending" | "arrives" | "tbn";
export interface Reason {
  key: ReasonKey;
  usd?: number;
  days?: number;
  date?: string;
}
export interface Risk {
  score: number;
  reasons: Reason[];
}

export function riskOf(v: Voyage, today: string): Risk {
  const reasons: Reason[] = [];
  let s = 0;
  const dd = (v.exposure?.demUsd ?? 0) + (v.exposure?.detUsd ?? 0);
  if (dd > 0) {
    s += 24 + Math.min(16, dd / 5_000);
    reasons.push({ key: "dem", usd: dd });
  }
  const w = waitDays(v, today);
  if (w > 0) {
    s += Math.min(30, w);
    reasons.push({ key: "wait", days: w });
  }
  const unpaid = v.exposure?.payUsd ?? 0;
  if (unpaid > 0) {
    s += Math.min(25, unpaid / 1e6);
    reasons.push({ key: "unpaid", usd: unpaid });
  } else if (v.pending) {
    s += 12;
    reasons.push({ key: "pending" });
  }
  const d = daysToEta(v, today);
  if (d !== null && d >= 0 && d <= 7) {
    s += 8;
    reasons.push({ key: "arrives", date: v.eta! });
  }
  if (v.stage === "tbn") {
    s += 6;
    reasons.push({ key: "tbn" });
  }
  return { score: Math.round(Math.min(99, s)), reasons };
}

export interface Ranked {
  v: Voyage;
  score: number;
  reasons: Reason[];
}

export function rank(voyages: readonly Voyage[], today: string): Ranked[] {
  return voyages
    .map((v) => ({ v, ...riskOf(v, today) }))
    .sort((a, b) => b.score - a.score || (a.v.eta ?? "9").localeCompare(b.v.eta ?? "9"));
}

export function riskTone(score: number): 1 | 2 | 3 {
  return score >= 50 ? 3 : score >= 20 ? 2 : 1;
}

export const ATTENTION_SCORE = 40;


export type Lens = "risk" | "arrivals" | "exposure" | "pl";

export function lensTest(lens: Lens, r: Ranked, today: string): boolean {
  if (lens === "risk") return r.score >= ATTENTION_SCORE;
  if (lens === "arrivals") {
    const d = daysToEta(r.v, today);
    return d !== null && d >= 0 && d <= 14;
  }
  if (lens === "exposure") return (r.v.exposure?.totalUsd ?? 0) > 0 || r.v.pending;
  return true;
}

export function watchList(ranked: readonly Ranked[], stage: Stage | null, lens: Lens | null, today: string): Ranked[] {
  const out = ranked.filter((r) => (!stage || r.v.stage === stage) && (!lens || lensTest(lens, r, today)));
  return lens === "pl" ? [...out].sort((a, b) => b.v.est.pl - a.v.est.pl) : out;
}

export function matches(v: Voyage, query: string): boolean {
  const q = foldTr(query.trim());
  if (!q) return true;
  return [v.vessel, v.no, v.title, v.from, v.to, v.segment, v.cargo.productName].some((x) => x && foldTr(x).includes(q));
}
