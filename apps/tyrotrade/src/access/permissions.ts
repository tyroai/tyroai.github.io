import { CBOT_ROUTE_IDS } from "@/cbot/routes";
import { NONAGRO_ROUTE_IDS } from "@/nonagro/routes";


export const PERMISSIONS = {
  EM_OVERVIEW_VIEW: "em-overview.view",
  VESSELS_VIEW: "vessels.view",
  VESSELS_EDIT: "vessels.edit",
  FIXED_COSTS_VIEW: "fixed-costs.view",
  DATA_VIEW: "data.view",
  CBOT_VIEW: "cbot.view",
  NONAGRO_VIEW: "nonagro.view",
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export const ALL_PERMISSIONS: readonly Permission[] = Object.values(PERMISSIONS);

export const EXPLICIT_ONLY_PERMISSIONS: ReadonlySet<Permission> = new Set<Permission>([
  PERMISSIONS.CBOT_VIEW,
  PERMISSIONS.NONAGRO_VIEW,
]);

export const FULL_ADMIN_EXPLICIT: ReadonlySet<Permission> = new Set<Permission>([PERMISSIONS.NONAGRO_VIEW]);

export const PERMISSION_LABEL_KEY: Readonly<Record<Permission, string>> = {
  [PERMISSIONS.EM_OVERVIEW_VIEW]: "nav.emOverview",
  [PERMISSIONS.VESSELS_VIEW]: "nav.vessels",
  [PERMISSIONS.VESSELS_EDIT]: "access.my.vesselsEdit",
  [PERMISSIONS.FIXED_COSTS_VIEW]: "nav.fixedCosts",
  [PERMISSIONS.DATA_VIEW]: "nav.data",
  [PERMISSIONS.CBOT_VIEW]: "cbot.title",
  [PERMISSIONS.NONAGRO_VIEW]: "nonagro.title",
};

export const ROUTE_PERMISSION: Readonly<Record<string, Permission>> = {
  "em-overview": PERMISSIONS.EM_OVERVIEW_VIEW,
  vessels: PERMISSIONS.VESSELS_VIEW,
  "fixed-costs": PERMISSIONS.FIXED_COSTS_VIEW,
  data: PERMISSIONS.DATA_VIEW,
  ...Object.fromEntries(CBOT_ROUTE_IDS.map((id) => [id, PERMISSIONS.CBOT_VIEW])),
  ...Object.fromEntries(NONAGRO_ROUTE_IDS.map((id) => [id, PERMISSIONS.NONAGRO_VIEW])),
};

export const ROUTE_ALSO: Readonly<Record<string, Permission>> = {
  "nonagro-overview": PERMISSIONS.EM_OVERVIEW_VIEW,
  "nonagro-vessels": PERMISSIONS.VESSELS_VIEW,
  "nonagro-fixed-costs": PERMISSIONS.FIXED_COSTS_VIEW,
};
