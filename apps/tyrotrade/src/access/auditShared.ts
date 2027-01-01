import type { Permission } from "@/access/permissions";


export interface AuditPerson {
  id: string;
  name: string;
  upn: string;
  aliases: string[];
  verified: boolean;
  isAdmin: boolean;
  roles: { id: string; label: string }[];
  permissions: Permission[];
  centersRaw: string[];
  centers: string[];
  allCenters: boolean;
  vesselSegments: string[];
  routeIds: string[];
  routeAccess: RouteAccess[];
}

export interface RouteAccess {
  routeId: string;
  via: "role" | "admin" | "centers" | "open" | "none";
  roleId?: string;
}

export interface AuditRoute {
  id: string;
  labelKey: string;
  permission: Permission | null;
  adminOnly: boolean;
  people: AuditPerson[];
  openToAll: boolean;
  roles: { id: string; label: string }[];
  extraPermissions: {
    permission: Permission;
    labelKey: string;
    roles: { id: string; label: string }[];
    people: AuditPerson[];
  }[];
  viaCounts: { role: number; admin: number; centers: number; open: number };
}

export interface AuditCenter {
  label: string;
  rawNames: string[];
  grantedRaw: string[];
  people: AuditPerson[];
  aliasRaw: string[];
  owners: string[];
}

export interface AccessAudit {
  people: AuditPerson[];
  admins: AuditPerson[];
  roles: {
    id: string;
    label: string;
    grants: Permission[] | "all";
    memberCount: number;
    everyone: boolean;
    routeIds: string[];
  }[];
  routes: AuditRoute[];
  centers: AuditCenter[];
  permissionLabelKey: Readonly<Record<Permission, string>>;
  stats: {
    people: number;
    admins: number;
    roles: number;
    centersTotal: number;
    centersGranted: number;
    centersUngranted: number;
    centersWithAlias: number;
    unverified: number;
    peopleWithoutCenter: number;
  };
}

export const ROUTE_LABEL_KEY: Readonly<Record<string, string>> = {
  "em-overview": "nav.emOverview",
  vessels: "nav.vessels",
  "fixed-costs": "nav.fixedCosts",
  data: "nav.data",
  "cbot-dashboard": "cbot.title",
  "nonagro-fixed-costs": "nonagro.title",
  dashboard: "nav.dashboard",
  chat: "nav.chat",
  profile: "profile.title",
  notifications: "notif.title",
  "whats-new": "whatsNew.title",
  help: "nav.help",
  security: "nav.security",
  definitions: "nav.definitions",
};

export const ROUTE_ORDER: readonly string[] = [
  "em-overview",
  "vessels",
  "fixed-costs",
  "data",
  "cbot-dashboard",
  "nonagro-fixed-costs",
  "dashboard",
  "chat",
  "profile",
  "notifications",
  "whats-new",
  "help",
  "security",
  "definitions",
];


export const ADMIN_ONLY_ROUTE_IDS: ReadonlySet<string> = new Set(["security", "definitions"]);
