import type { VesselMilestones, VesselStatus } from "@/freight/lib/dataverse/entities";

export function computeRouteProgress(
  ms: VesselMilestones,
  vesselStatus: VesselStatus | undefined,
  now: Date = new Date()
): number {
  const t = (iso: string | null): number | null => {
    if (!iso) return null;
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? null : d.getTime();
  };

  const lpEta = t(ms.lpEta);
  const lpNor = t(ms.lpNorAccepted);
  const lpSd = t(ms.lpSd);
  const lpEd = t(ms.lpEd);
  const bl = t(ms.blDate);
  const dpEta = t(ms.dpEta);
  const dpNor = t(ms.dpNorAccepted);
  const N = now.getTime();

  if (vesselStatus === "Cancelled") return 0;
  if (vesselStatus === "To Be Nominated" || vesselStatus === "Nominated")
    return 0;

  if (dpNor && N >= dpNor) return 1;
  if (
    (vesselStatus === "Completed" || vesselStatus === "Closed") &&
    dpEta &&
    N >= dpEta
  )
    return 1;
  if (vesselStatus === "Closed") return 1;

  if (dpEta && N >= dpEta) return 0.95;

  const departureTs = bl ?? lpEd;
  if (departureTs && dpEta) {
    if (N <= departureTs) return 0.1;
    if (N >= dpEta) return 0.95;
    const span = dpEta - departureTs;
    const elapsed = N - departureTs;
    const transitFrac = elapsed / span;
    return 0.1 + transitFrac * 0.85;
  }
  if (departureTs && N >= departureTs) return 0.15;

  if (lpSd && N >= lpSd && (!lpEd || N < lpEd)) return 0.08;
  if (lpEd && N >= lpEd) return 0.1;

  if (lpNor && N >= lpNor) return 0.06;

  if (lpEta && N >= lpEta) return 0.04;

  return 0;
}

export interface RouteProgressInfo {
  progress: number;
  stage:
    | "pre-loading"
    | "at-loading-port"
    | "loading"
    | "in-transit"
    | "at-discharge-port"
    | "discharged";
}

export function describeProgress(
  ms: VesselMilestones,
  vesselStatus: VesselStatus | undefined,
  now: Date = new Date()
): RouteProgressInfo {
  const progress = computeRouteProgress(ms, vesselStatus, now);
  let stage: RouteProgressInfo["stage"];
  if (progress >= 1) stage = "discharged";
  else if (progress >= 0.95) stage = "at-discharge-port";
  else if (progress > 0.1) stage = "in-transit";
  else if (progress >= 0.08) stage = "loading";
  else if (progress >= 0.04) stage = "at-loading-port";
  else stage = "pre-loading";
  return { progress, stage };
}
