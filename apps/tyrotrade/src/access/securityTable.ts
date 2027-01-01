import { PERMISSIONS, type Permission } from "@/access/permissions";


export const SECURITY_SET = "tyro_tradeusersecurities";
export const VALUE_BASE = 492150000;

export const SCREEN_OPTIONS: readonly Permission[] = [
  PERMISSIONS.EM_OVERVIEW_VIEW,
  PERMISSIONS.VESSELS_VIEW,
  PERMISSIONS.VESSELS_EDIT,
  PERMISSIONS.FIXED_COSTS_VIEW,
  PERMISSIONS.DATA_VIEW,
  PERMISSIONS.CBOT_VIEW,
  PERMISSIONS.NONAGRO_VIEW,
];

import { SEGMENT_OPTIONS } from "@/lib/fixtures/world";
export { SEGMENT_OPTIONS };

import { COST_CENTER_OPTIONS } from "@/lib/fixtures/world";
export { COST_CENTER_OPTIONS };

export const EM_CARD_OPTIONS: readonly string[] = ["period", "pnl", "realized", "demurrage", "pending"];

import { PNL_SEGMENT_OPTIONS } from "@/lib/fixtures/world";
export { PNL_SEGMENT_OPTIONS };

export const SECURITY_COLUMNS = [
  "tyro_tradeusersecurityid",
  "tyro_useremail",
  "tyro_isfulladmin",
  "tyro_iscostcenteradmin",
  "tyro_issegmentadmin",
  "tyro_isscreenadmin",
  "tyro_isautomationadmin",
  "tyro_canviewpersonnel",
  "tyro_screens",
  "tyro_segments",
  "tyro_costcenters",
  "tyro_emcards",
  "tyro_pnlsegments",
  "tyro_ownedcostcenters",
  "modifiedon",
] as const;

export interface SecurityRow {
  id: string;
  upn: string;
  isFullAdmin: boolean;
  isCostCenterAdmin: boolean;
  isSegmentAdmin: boolean;
  isScreenAdmin: boolean;
  isAutomationAdmin: boolean;
  canViewPersonnel: boolean;
  screens: Permission[];
  segments: string[];
  costCenters: string[];
  emCards: string[];
  pnlSegments: string[];
  ownedCostCenters: string[];
  modifiedOn: string | null;
}

export type SecurityFlag = "isFullAdmin" | "isScreenAdmin" | "isCostCenterAdmin" | "isSegmentAdmin";

export const FLAG_KEYS: readonly SecurityFlag[] = [
  "isFullAdmin",
  "isScreenAdmin",
  "isCostCenterAdmin",
  "isSegmentAdmin",
];

export const AUTOMATION_ROLE = "isAutomationAdmin";

export const PERSONNEL_ROLE = "canViewPersonnel";

export function normalizeUpn(value: string | null | undefined): string {
  return String(value ?? "").trim().toLowerCase();
}

function decode<T>(raw: unknown, options: readonly T[]): T[] {
  if (raw === null || raw === undefined || raw === "") return [];
  const out: T[] = [];
  for (const part of String(raw).split(",")) {
    const option = options[Number(part.trim()) - VALUE_BASE];
    if (option !== undefined && !out.includes(option)) out.push(option);
  }
  return out;
}

function encode<T>(items: readonly T[], options: readonly T[]): string | null {
  const values = items
    .map((x) => options.indexOf(x))
    .filter((i) => i >= 0)
    .sort((a, b) => a - b)
    .map((i) => String(VALUE_BASE + i));
  return values.length ? values.join(",") : null;
}

export function parseSecurityRow(raw: Record<string, unknown>): SecurityRow {
  return {
    id: String(raw.tyro_tradeusersecurityid ?? ""),
    upn: normalizeUpn(raw.tyro_useremail as string),
    isFullAdmin: raw.tyro_isfulladmin === true,
    isCostCenterAdmin: raw.tyro_iscostcenteradmin === true,
    isSegmentAdmin: raw.tyro_issegmentadmin === true,
    isScreenAdmin: raw.tyro_isscreenadmin === true,
    isAutomationAdmin: raw.tyro_isautomationadmin === true,
    canViewPersonnel: raw.tyro_canviewpersonnel === true,
    screens: decode(raw.tyro_screens, SCREEN_OPTIONS),
    segments: decode(raw.tyro_segments, SEGMENT_OPTIONS),
    costCenters: decode(raw.tyro_costcenters, COST_CENTER_OPTIONS),
    emCards: decode(raw.tyro_emcards, EM_CARD_OPTIONS),
    pnlSegments: decode(raw.tyro_pnlsegments, PNL_SEGMENT_OPTIONS),
    ownedCostCenters: decode(raw.tyro_ownedcostcenters, COST_CENTER_OPTIONS),
    modifiedOn: (raw.modifiedon as string) ?? null,
  };
}

export function securityBody(row: Omit<SecurityRow, "id" | "upn" | "modifiedOn">): Record<string, unknown> {
  return {
    tyro_isfulladmin: row.isFullAdmin,
    tyro_iscostcenteradmin: row.isCostCenterAdmin,
    tyro_issegmentadmin: row.isSegmentAdmin,
    tyro_isscreenadmin: row.isScreenAdmin,
    tyro_isautomationadmin: row.isAutomationAdmin,
    tyro_canviewpersonnel: row.canViewPersonnel,
    tyro_screens: encode(row.screens, SCREEN_OPTIONS),
    tyro_segments: encode(row.segments, SEGMENT_OPTIONS),
    tyro_costcenters: encode(row.costCenters, COST_CENTER_OPTIONS),
    tyro_emcards: encode(row.emCards, EM_CARD_OPTIONS),
    tyro_pnlsegments: encode(row.pnlSegments, PNL_SEGMENT_OPTIONS),
    tyro_ownedcostcenters: encode(row.ownedCostCenters, COST_CENTER_OPTIONS),
  };
}

export function emptySecurityRow(upn: string): SecurityRow {
  return {
    id: "",
    upn: normalizeUpn(upn),
    isFullAdmin: false,
    isCostCenterAdmin: false,
    isSegmentAdmin: false,
    isScreenAdmin: false,
    isAutomationAdmin: false,
    canViewPersonnel: false,
    screens: [],
    segments: [],
    costCenters: [],
    emCards: [],
    pnlSegments: [],
    ownedCostCenters: [],
    modifiedOn: null,
  };
}
