import { COST_CENTER_LIST, ENERGY_CENTERS, ENERGY_COMPANIES, RETIRED_FROM } from "@/freight/lib/definitions/definitionsState";

export const REPORT_COST_CENTER_LIST: readonly string[] = COST_CENTER_LIST;

export type CostCenter = string;

export const RETIRED_COST_CENTERS: Readonly<Record<string, string>> = RETIRED_FROM;

export function isRetiredCostCenter(costCenter: string, date: string): boolean {
  const from = RETIRED_COST_CENTERS[costCenter];
  if (!from || !date) return false;
  const day = date.length === 7 ? `${date}-01` : date.slice(0, 10);
  return day >= from;
}

export type Section = "trade" | "energy";

export function sectionOf(companyCode: string, costCenter: string): Section {
  return ENERGY_COMPANIES.has(companyCode.toUpperCase()) || ENERGY_CENTERS.has(costCenter) ? "energy" : "trade";
}

export function rowsOfSection<T extends { companyCode: string; costCenter: string }>(
  rows: readonly T[],
  section: Section,
): T[] {
  return rows.filter((r) => sectionOf(r.companyCode, r.costCenter) === section);
}
