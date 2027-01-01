import type { AccessProfile } from "@/access";
import { COST_CENTER_LIST, ENERGY_CENTERS } from "@/freight/lib/definitions/definitionsState";

export function sectionScope(access: AccessProfile, energy: boolean): AccessProfile {
  if (energy) {
    const centers = new Set(ENERGY_CENTERS) as AccessProfile["costCenters"];
    return { ...access, costCenters: centers, section: "energy" as const };
  }
  if (ENERGY_CENTERS.size === 0) return access;
  const base = access.costCenters === "all" ? COST_CENTER_LIST : [...access.costCenters];
  const centers = new Set(base.filter((c) => !ENERGY_CENTERS.has(c))) as AccessProfile["costCenters"];
  return { ...access, costCenters: centers, tradeWide: access.costCenters === "all" };
}
