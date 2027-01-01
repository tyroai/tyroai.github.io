import { costCenterLabel } from "@/freight/data/costCenterLabels";
import { normalizeUpn, type SecurityRow } from "@/access/securityTable";


export interface CostCenterOwner {
  name: string;
  upn: string;
}

export type CostCenterOwnerMap = ReadonlyMap<string, readonly CostCenterOwner[]>;

export function buildOwnerMap(
  rows: readonly Pick<SecurityRow, "upn" | "ownedCostCenters">[],
  names: ReadonlyMap<string, string>,
): CostCenterOwnerMap {
  const map = new Map<string, CostCenterOwner[]>();
  for (const row of rows) {
    const upn = normalizeUpn(row.upn);
    for (const center of row.ownedCostCenters) {
      const list = map.get(center) ?? [];
      list.push({ upn, name: names.get(upn) ?? upn });
      map.set(center, list);
    }
  }
  for (const list of map.values()) list.sort((a, b) => a.name.localeCompare(b.name, "tr"));
  return map;
}

export function ownersOf(map: CostCenterOwnerMap, center: string | null | undefined): readonly CostCenterOwner[] {
  const key = costCenterLabel(center ?? "");
  return (key && map.get(key)) || [];
}
