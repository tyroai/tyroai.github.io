
import type { Project } from "@/freight/lib/dataverse/entities";
import { isSea } from "@/freight/lib/dataverse/entities";
import { selectStage } from "@/freight/lib/selectors/project";

const pexels = (id: number) =>
  `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=1200&fit=crop`;

const unsplash = (id: string) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1200&q=80`;

export const HERO_PENDING = pexels(31637365);

export const HERO_LOADING = pexels(19500302);

export const HERO_IN_TRANSIT = pexels(35982637);

export const HERO_COMPLETED = pexels(6572431);

export const HERO_ROAD = unsplash("1532330393533-443990a51d10");

export const HERO_OFFICE = pexels(5324900);

function isPortResolved(
  p?: { name?: string; lat?: number; lon?: number } | null
): boolean {
  if (!p) return false;
  const hasName =
    typeof p.name === "string" && p.name.trim().length > 0 && p.name !== "—";
  const hasCoords =
    typeof p.lat === "number" &&
    typeof p.lon === "number" &&
    (p.lat !== 0 || p.lon !== 0);
  return hasName && hasCoords;
}

export function selectHeroImage(
  project: Project,
  now: Date = new Date()
): string {
  const explicit = project.vesselPlan?.heroImageUrl;
  if (explicit) return explicit;

  const lpResolved = isPortResolved(project.vesselPlan?.loadingPort);
  const dpResolved = isPortResolved(project.vesselPlan?.dischargePort);
  if (!lpResolved && !dpResolved) return HERO_OFFICE;

  if (!isSea(project)) return HERO_ROAD;

  const stage = selectStage(project, now);
  if (stage) {
    if (stage === "discharged") return HERO_COMPLETED;
    if (stage === "in-transit" || stage === "at-discharge-port") {
      return HERO_IN_TRANSIT;
    }
    if (stage === "loading" || stage === "at-loading-port") {
      return HERO_LOADING;
    }
  }

  const vs = project.vesselPlan?.vesselStatus;
  if (vs === "Completed") return HERO_COMPLETED;
  if (vs === "Commenced") return HERO_IN_TRANSIT;
  return HERO_PENDING;
}
