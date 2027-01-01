import {
  applyPeriodFilter,
  DEFAULT_PERIOD,
  type PeriodKey,
} from "@/freight/lib/dashboard/periods";
import { getCurrentFyKey } from "@/freight/lib/dashboard/financialPeriod";
import { PROJECT_ID_EXCEPTIONS } from "@/freight/lib/dataverse/refreshAll";
import type { Project } from "@/freight/lib/dataverse/entities";

const PROJECT_ID_EXCEPTION_SET = new Set(PROJECT_ID_EXCEPTIONS);

export const UNDEFINED_VOYAGE_TYPE = "Tanımsız";

export const VESSEL_OPS_DEFAULT_STATUSES = ["To Be Nominated", "Nominated", "Commenced"] as const;

export interface ProjectFilterState {
  period: PeriodKey;
  fyKey: string | null;

  statuses: Set<string>;
  groups: Set<string>;
  incoterms: Set<string>;
  segments: Set<string>;
  voyageStatuses: Set<string>;
  voyageTypes: Set<string>;
  traders: Set<string>;
  mainTraders: Set<string>;
  companies: Set<string>;
  suppliers: Set<string>;
  buyers: Set<string>;
  vessels: Set<string>;
  loadingPorts: Set<string>;
  dischargePorts: Set<string>;
  projectNos: Set<string>;

  includeWithoutShipPlan: boolean;

  includeTerminalPurchase: boolean;
}

import { TERMINAL_SEGMENT } from "@/lib/fixtures/world";
export { TERMINAL_SEGMENT };
export const TERMINAL_PURCHASE_DIRECTION = "Satınalma";

interface MakeEmptyOptions {
  includeWithoutShipPlan?: boolean;
  period?: PeriodKey;
  fyKey?: string | null;
  includeTerminalPurchase?: boolean;
}

export function makeEmptyFilters(
  opts: MakeEmptyOptions = {}
): ProjectFilterState {
  const period = opts.period ?? DEFAULT_PERIOD;
  return {
    period,
    fyKey:
      period === "fy"
        ? (opts.fyKey ?? getCurrentFyKey())
        : (opts.fyKey ?? null),
    statuses: new Set(),
    groups: new Set(),
    incoterms: new Set(),
    segments: new Set(),
    voyageStatuses: new Set(),
    voyageTypes: new Set(),
    traders: new Set(),
    mainTraders: new Set(),
    companies: new Set(),
    suppliers: new Set(),
    buyers: new Set(),
    vessels: new Set(),
    loadingPorts: new Set(),
    dischargePorts: new Set(),
    projectNos: new Set(),
    includeWithoutShipPlan: opts.includeWithoutShipPlan ?? true,
    includeTerminalPurchase: opts.includeTerminalPurchase ?? true,
  };
}

export function applyProjectFilter(
  projects: Project[],
  fInput: ProjectFilterState,
  now: Date = new Date()
): Project[] {
  const EMPTY = new Set<string>();
  const f: ProjectFilterState = {
    ...fInput,
    statuses: fInput.statuses ?? EMPTY,
    groups: fInput.groups ?? EMPTY,
    incoterms: fInput.incoterms ?? EMPTY,
    segments: fInput.segments ?? EMPTY,
    voyageStatuses: fInput.voyageStatuses ?? EMPTY,
    voyageTypes: fInput.voyageTypes ?? EMPTY,
    traders: fInput.traders ?? EMPTY,
    mainTraders: fInput.mainTraders ?? EMPTY,
    companies: fInput.companies ?? EMPTY,
    suppliers: fInput.suppliers ?? EMPTY,
    buyers: fInput.buyers ?? EMPTY,
    vessels: fInput.vessels ?? EMPTY,
    loadingPorts: fInput.loadingPorts ?? EMPTY,
    dischargePorts: fInput.dischargePorts ?? EMPTY,
    projectNos: fInput.projectNos ?? EMPTY,
    includeTerminalPurchase: fInput.includeTerminalPurchase ?? true,
  };

  const periodFiltered = applyPeriodFilter(projects, f.period, f.fyKey, now);
  const seenIds = new Set(periodFiltered.map((p) => p.projectNo));
  const exceptionsDropped = projects.filter(
    (p) => PROJECT_ID_EXCEPTION_SET.has(p.projectNo) && !seenIds.has(p.projectNo)
  );
  const merged =
    exceptionsDropped.length > 0
      ? [...periodFiltered, ...exceptionsDropped]
      : periodFiltered;

  return merged.filter((p) => {
    const isExceptionProject = PROJECT_ID_EXCEPTION_SET.has(p.projectNo);

    if (
      !f.includeWithoutShipPlan &&
      !p.vesselPlan &&
      !isExceptionProject
    )
      return false;
    if (f.voyageStatuses.size > 0) {
      const vs = p.vesselPlan?.vesselStatus ?? "";
      if (!f.voyageStatuses.has(vs)) return false;
    }
    if (f.voyageTypes.size > 0) {
      const vt = (p.vesselPlan?.voyageType ?? "").trim() || UNDEFINED_VOYAGE_TYPE;
      if (!f.voyageTypes.has(vt)) return false;
    }
    if (f.statuses.size > 0 && !f.statuses.has(p.status)) return false;
    if (f.groups.size > 0 && !f.groups.has(p.projectGroup)) return false;
    if (f.incoterms.size > 0 && !f.incoterms.has(p.incoterm)) return false;
    if (f.segments.size > 0) {
      if (!p.segment || !f.segments.has(p.segment)) return false;
    }
    if (f.traders.size > 0 && !f.traders.has(p.traderNo)) return false;
    if (f.mainTraders.size > 0 && !f.mainTraders.has(p.mainTraderNo))
      return false;
    if (
      f.companies.size > 0 &&
      !f.companies.has(p.vesselPlan?.companyId ?? "")
    )
      return false;
    if (f.suppliers.size > 0) {
      const sup = (p.vesselPlan?.supplier ?? "").trim();
      if (!f.suppliers.has(sup)) return false;
    }
    if (f.buyers.size > 0) {
      const buy = (p.vesselPlan?.buyer ?? "").trim();
      if (!f.buyers.has(buy)) return false;
    }
    if (f.vessels.size > 0) {
      const ves = (p.vesselPlan?.vesselName ?? "").trim();
      if (!f.vessels.has(ves)) return false;
    }
    if (f.loadingPorts.size > 0) {
      const lp = (p.vesselPlan?.loadingPort?.name ?? "").trim();
      if (!f.loadingPorts.has(lp)) return false;
    }
    if (f.dischargePorts.size > 0) {
      const dp = (p.vesselPlan?.dischargePort?.name ?? "").trim();
      if (!f.dischargePorts.has(dp)) return false;
    }
    if (f.projectNos.size > 0 && !f.projectNos.has(p.projectNo)) return false;
    if (
      !f.includeTerminalPurchase &&
      p.segment === TERMINAL_SEGMENT &&
      (p.vesselPlan?.voyageType ?? "").trim() === TERMINAL_PURCHASE_DIRECTION
    )
      return false;
    return true;
  });
}

export function projectFilterCount(
  f: ProjectFilterState,
  shipPlanDefault: boolean = true,
  periodDefault: PeriodKey = DEFAULT_PERIOD,
  terminalDefault: boolean = true
): number {
  const periodActive =
    f.period !== periodDefault ||
    (f.period === "fy" && f.fyKey !== null && f.fyKey !== getCurrentFyKey());
  return (
    (f.statuses?.size ?? 0) +
    (f.groups?.size ?? 0) +
    (f.incoterms?.size ?? 0) +
    (f.segments?.size ?? 0) +
    (f.voyageStatuses?.size ?? 0) +
    (f.voyageTypes?.size ?? 0) +
    (f.traders?.size ?? 0) +
    (f.mainTraders?.size ?? 0) +
    (f.companies?.size ?? 0) +
    (f.suppliers?.size ?? 0) +
    (f.buyers?.size ?? 0) +
    (f.vessels?.size ?? 0) +
    (f.loadingPorts?.size ?? 0) +
    (f.dischargePorts?.size ?? 0) +
    (f.projectNos?.size ?? 0) +
    (f.includeWithoutShipPlan === shipPlanDefault ? 0 : 1) +
    ((f.includeTerminalPurchase ?? true) === terminalDefault ? 0 : 1) +
    (periodActive ? 1 : 0)
  );
}

export interface AvailableOptions {
  statuses: string[];
  groups: string[];
  incoterms: string[];
  segments: string[];
  voyageStatuses: string[];
  voyageTypes: string[];
  traders: string[];
  mainTraders: string[];
  companies: string[];
  suppliers: string[];
  buyers: string[];
  vessels: string[];
  loadingPorts: string[];
  dischargePorts: string[];
  projects: Array<{ value: string; label: string; keywords: string[]; sub?: string }>;
}

const CANONICAL_VOYAGE_STATUSES = [
  "To Be Nominated",
  "Nominated",
  "Commenced",
  "Completed",
  "Closed",
  "Cancelled",
] as const;

export function extractAvailableOptions(
  projects: Project[]
): AvailableOptions {
  const s = new Set<string>();
  const g = new Set<string>();
  const i = new Set<string>();
  const seg = new Set<string>();
  const vs = new Set<string>();
  const vt = new Set<string>();
  const tr = new Set<string>();
  const mtr = new Set<string>();
  const co = new Set<string>();
  const sup = new Set<string>();
  const buy = new Set<string>();
  const ves = new Set<string>();
  const lp = new Set<string>();
  const dp = new Set<string>();
  for (const cs of CANONICAL_VOYAGE_STATUSES) vs.add(cs);
  for (const p of projects) {
    if (p.status) s.add(p.status);
    if (p.projectGroup) g.add(p.projectGroup);
    if (p.incoterm) i.add(p.incoterm);
    if (p.segment) seg.add(p.segment);
    if (p.vesselPlan?.vesselStatus) vs.add(p.vesselPlan.vesselStatus);
    vt.add(p.vesselPlan?.voyageType?.trim() || UNDEFINED_VOYAGE_TYPE);
    if (p.traderNo) tr.add(p.traderNo);
    if (p.mainTraderNo) mtr.add(p.mainTraderNo);
    if (p.vesselPlan?.companyId) co.add(p.vesselPlan.companyId);
    const supplier = p.vesselPlan?.supplier?.trim();
    if (supplier) sup.add(supplier);
    const buyer = p.vesselPlan?.buyer?.trim();
    if (buyer) buy.add(buyer);
    const vessel = p.vesselPlan?.vesselName?.trim();
    if (vessel && vessel !== "—") ves.add(vessel);
    const loadingPort = p.vesselPlan?.loadingPort?.name?.trim();
    if (loadingPort && loadingPort !== "—") lp.add(loadingPort);
    const dischargePort = p.vesselPlan?.dischargePort?.name?.trim();
    if (dischargePort && dischargePort !== "—") dp.add(dischargePort);
  }
  const projectOptions = projects
    .map((p) => ({
      value: p.projectNo,
      label: `${p.projectNo} — ${truncate(p.projectName, 60)}`,
      keywords: [
        p.projectNo,
        p.projectName,
        p.segment ?? "",
        p.projectGroup ?? "",
        p.vesselPlan?.vesselName ?? "",
      ].filter(Boolean),
      sub: p.vesselPlan?.vesselName
        ? `Gemi: ${p.vesselPlan.vesselName}`
        : undefined,
    }))
    .sort((a, b) => b.value.localeCompare(a.value));

  const voyageStatuses = [
    ...CANONICAL_VOYAGE_STATUSES.filter((c) => vs.has(c)),
    ...[...vs]
      .filter(
        (v) => !(CANONICAL_VOYAGE_STATUSES as readonly string[]).includes(v)
      )
      .sort(),
  ];

  return {
    statuses: [...s].sort(),
    groups: [...g].sort(),
    incoterms: [...i].sort(),
    segments: [...seg].sort(),
    voyageStatuses,
    voyageTypes: [...vt].sort(),
    traders: [...tr].sort(),
    mainTraders: [...mtr].sort(),
    companies: [...co].sort(),
    suppliers: [...sup].sort(),
    buyers: [...buy].sort(),
    vessels: [...ves].sort(),
    loadingPorts: [...lp].sort(),
    dischargePorts: [...dp].sort(),
    projects: projectOptions,
  };
}

function truncate(s: string, max: number): string {
  const t = (s ?? "").trim();
  if (t.length <= max) return t;
  return t.slice(0, max - 1) + "…";
}
