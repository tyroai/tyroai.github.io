import * as React from "react";
import { dvApi } from "@/lib/dataverse";
import { fetchUserNames } from "@/access/securityClient";
import { SECURITY_SET, parseSecurityRow } from "@/access/securityTable";
import { buildOwnerMap, type CostCenterOwnerMap } from "@/access/costCenterOwnerMap";

export { buildOwnerMap, ownersOf } from "@/access/costCenterOwnerMap";
export type { CostCenterOwner, CostCenterOwnerMap } from "@/access/costCenterOwnerMap";


const EMPTY: CostCenterOwnerMap = new Map();


let current: CostCenterOwnerMap = EMPTY;
let loading: Promise<void> | null = null;
const listeners = new Set<() => void>();

async function load(): Promise<void> {
  const data = (await dvApi(
    `/${SECURITY_SET}?$select=tyro_useremail,tyro_ownedcostcenters&$filter=tyro_ownedcostcenters ne null`,
  )) as { value?: Record<string, unknown>[] } | null;
  const rows = (data?.value ?? []).map(parseSecurityRow);
  const names = await fetchUserNames(rows.map((r) => r.upn)).catch(() => new Map<string, string>());
  current = buildOwnerMap(rows, names);
  listeners.forEach((fn) => fn());
}

function ensureLoaded(): void {
  if (loading) return;
  loading = load().catch(() => {
    loading = null;
  });
}

function subscribe(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function invalidateCostCenterOwners(): void {
  loading = null;
  ensureLoaded();
}

export function clearCostCenterOwners(): void {
  current = EMPTY;
  loading = null;
  listeners.forEach((fn) => fn());
}

export function ownersKnown(map: CostCenterOwnerMap): boolean {
  return map !== EMPTY;
}

export function useCostCenterOwners(): CostCenterOwnerMap {
  React.useEffect(() => ensureLoaded(), []);
  return React.useSyncExternalStore(subscribe, () => current, () => EMPTY);
}
