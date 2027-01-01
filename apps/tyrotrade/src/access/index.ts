
export {
  PERMISSIONS,
  ROUTE_PERMISSION,
  ROUTE_ALSO,
  ALL_PERMISSIONS,
  PERMISSION_LABEL_KEY,
} from "@/access/permissions";
export type { Permission } from "@/access/permissions";

export {
  resolveAccessFromRow,
  devFullAccess,
  can,
  canEnterApp,
  canOpenRoute,
  canSeeCostCenter,
  scopeRowsByCostCenter,
  scopeProjectsBySegment,
  DENIED,
} from "@/access/resolve";
export type { AccessProfile } from "@/access/resolve";
