import type { CostCenter } from "@/freight/lib/dataverse/fixedCosts";
import { REPORT_COST_CENTER_LIST } from "@/freight/lib/dataverse/costCenters";
import { costCenterLabel } from "@/freight/data/costCenterLabels";
import {
  ALL_PERMISSIONS,
  EXPLICIT_ONLY_PERMISSIONS,
  FULL_ADMIN_EXPLICIT,
  PERMISSIONS,
  ROUTE_ALSO,
  ROUTE_PERMISSION,
  type Permission,
} from "@/access/permissions";
import { AUTOMATION_ROLE, FLAG_KEYS, PERSONNEL_ROLE, type SecurityRow } from "@/access/securityTable";


export interface AccessProfile {
  identity: string;
  personId: string | null;
  label: string;
  verified: boolean;
  isAdmin: boolean;
  registered: boolean;
  roles: readonly string[];
  permissions: ReadonlySet<Permission>;
  costCenters: "all" | ReadonlySet<CostCenter>;
  vesselSegments: "all" | ReadonlySet<string>;
  emCards: "all" | ReadonlySet<string>;
  pnlSegments: "all" | ReadonlySet<string>;
  seesPersonnel: boolean;
  section?: "energy";
  tradeWide?: boolean;
}

export const EMPTY_CENTERS: ReadonlySet<CostCenter> = new Set<CostCenter>();
export const EMPTY_SEGMENTS: ReadonlySet<string> = new Set<string>();

export const DENIED: AccessProfile = {
  identity: "",
  personId: null,
  label: "",
  verified: false,
  registered: false,
  isAdmin: false,
  roles: [],
  permissions: new Set<Permission>(),
  costCenters: EMPTY_CENTERS,
  vesselSegments: EMPTY_SEGMENTS,
  emCards: "all",
  pnlSegments: "all",
  seesPersonnel: false,
};

export function resolveAccessFromRow(
  identity: string | null | undefined,
  row: SecurityRow | null,
  name?: string | null,
): AccessProfile {
  const raw = (identity ?? "").trim();
  if (!row) return { ...DENIED, identity: raw, label: raw };

  const isAdmin = row.isFullAdmin;

  const permissions = new Set<Permission>();
  if (isAdmin || row.isScreenAdmin) {
    for (const p of ALL_PERMISSIONS) if (!EXPLICIT_ONLY_PERMISSIONS.has(p)) permissions.add(p);
  }
  if (isAdmin) for (const p of FULL_ADMIN_EXPLICIT) permissions.add(p);
  for (const p of row.screens) permissions.add(p);

  let costCenters: AccessProfile["costCenters"];
  if (isAdmin || row.isCostCenterAdmin) {
    costCenters = "all";
  } else {
    const known = new Set<string>([...REPORT_COST_CENTER_LIST, ...REPORT_COST_CENTER_LIST.map(costCenterLabel)]);
    const granted = new Set(row.costCenters.filter((c) => known.has(c)) as CostCenter[]);
    costCenters = granted.size ? expandRenames(granted) : EMPTY_CENTERS;
  }

  let vesselSegments: AccessProfile["vesselSegments"];
  if (isAdmin) vesselSegments = "all";
  else if (!permissions.has(PERMISSIONS.VESSELS_VIEW) && !permissions.has(PERMISSIONS.DATA_VIEW)) {
    vesselSegments = EMPTY_SEGMENTS;
  }
  else if (row.isSegmentAdmin) vesselSegments = "all";
  else vesselSegments = new Set(row.segments);

  return {
    identity: raw,
    personId: row.upn,
    label: name?.trim() || row.upn,
    verified: true,
    registered: true,
    isAdmin,
    roles: [
      ...FLAG_KEYS.filter((f) => row[f]),
      ...(row.canViewPersonnel ? [PERSONNEL_ROLE] : []),
      ...(row.isAutomationAdmin ? [AUTOMATION_ROLE] : []),
    ],
    permissions,
    costCenters,
    vesselSegments,
    emCards: isAdmin || !row.emCards.length ? "all" : new Set(row.emCards),
    pnlSegments: isAdmin || !row.pnlSegments.length ? "all" : new Set(row.pnlSegments),
    seesPersonnel: row.canViewPersonnel,
  };
}

export function devFullAccess(identity: string | null | undefined): AccessProfile {
  const raw = (identity ?? "").trim();
  return {
    ...DENIED,
    identity: raw,
    label: `${raw || "dev"} (DEV tam yetki)`,
    isAdmin: true,
    permissions: new Set(ALL_PERMISSIONS),
    costCenters: "all",
    vesselSegments: "all",
    seesPersonnel: true,
  };
}


export function can(profile: AccessProfile, permission: Permission): boolean {
  if (profile.permissions.has(permission)) return true;
  return profile.isAdmin && (!EXPLICIT_ONLY_PERMISSIONS.has(permission) || FULL_ADMIN_EXPLICIT.has(permission));
}

export function canEnterApp(profile: AccessProfile): boolean {
  return profile.registered || profile.isAdmin;
}

const ADMIN_ONLY_ROUTES: ReadonlySet<string> = new Set(["security", "definitions"]);

export function canOpenRoute(profile: AccessProfile, routeId: string): boolean {
  if (ADMIN_ONLY_ROUTES.has(routeId)) return profile.isAdmin;
  const permission = ROUTE_PERMISSION[routeId];
  const also = ROUTE_ALSO[routeId];
  if (also !== undefined && !can(profile, also)) return false;
  return permission === undefined ? true : can(profile, permission);
}

export function expandRenames(granted: ReadonlySet<CostCenter>): ReadonlySet<CostCenter> {
  const canon = new Set<string>();
  for (const c of granted) canon.add(costCenterLabel(c));
  const out = new Set<CostCenter>(granted);
  for (const raw of REPORT_COST_CENTER_LIST) {
    if (canon.has(costCenterLabel(raw))) out.add(raw);
  }
  return out;
}

export function canSeeCostCenter(profile: AccessProfile, costCenter: string): boolean {
  if (profile.costCenters === "all") return true;
  return (profile.costCenters as ReadonlySet<string>).has(costCenter);
}

export function scopeRowsByCostCenter<T extends { costCenter: string }>(
  rows: readonly T[],
  profile: AccessProfile,
): readonly T[] {
  if (profile.costCenters === "all") return rows;
  const allowed = profile.costCenters as ReadonlySet<string>;
  if (allowed.size === 0) return [];
  return rows.filter((r) => allowed.has(r.costCenter));
}

export function scopeProjectsBySegment<T extends { segment?: string | null }>(
  projects: readonly T[],
  profile: AccessProfile,
): readonly T[] {
  if (profile.vesselSegments === "all") return projects;
  const allowed = profile.vesselSegments;
  if (allowed.size === 0) return [];
  return projects.filter((p) => !!p.segment && allowed.has(p.segment));
}
