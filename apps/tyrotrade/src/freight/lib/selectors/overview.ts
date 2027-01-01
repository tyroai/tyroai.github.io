import { SEGMENT_REGION } from "@/lib/fixtures/world";

import type { Project } from "@/freight/lib/dataverse/entities";
import { isAmountOnly, parsePaymentBalance, decodePaymentStatus } from "@/freight/lib/paymentStatus";
import { buildVesselLabelLookup } from "@/freight/lib/vesselLabel";


export type VesselGroup = "Asia" | "Europe" | "International";

export const GROUP_ORDER: VesselGroup[] = [
  "Asia",
  "Europe",
  "International",
];

export const GROUP_META: Record<
  VesselGroup,
  {
    label: string;
    solid: string;
    gradient: string;
    ring: string;
    tint: string;
  }
> = {
  Asia: {
    label: "Asia",
    solid: "#0284c7",
    gradient: "linear-gradient(135deg, #38bdf8 0%, #0284c7 55%, #075985 100%)",
    ring: "rgba(2, 132, 199, 0.45)",
    tint: "rgba(2, 132, 199, 0.08)",
  },
  Europe: {
    label: "Europe",
    solid: "#059669",
    gradient: "linear-gradient(135deg, #34d399 0%, #059669 55%, #065f46 100%)",
    ring: "rgba(5, 150, 105, 0.45)",
    tint: "rgba(5, 150, 105, 0.08)",
  },
  International: {
    label: "International",
    solid: "#7c3aed",
    gradient: "linear-gradient(135deg, #c084fc 0%, #8b5cf6 55%, #6d28d9 100%)",
    ring: "rgba(124, 58, 237, 0.45)",
    tint: "rgba(124, 58, 237, 0.08)",
  },
};

export function classifySegmentGroup(
  segment: string | null | undefined
): VesselGroup {
  return (SEGMENT_REGION[(segment ?? "").trim()] as VesselGroup) ?? "International";
}

export function segmentsForGroup(
  projects: Project[],
  group: VesselGroup
): string[] {
  const out = new Set<string>();
  for (const p of projects) {
    const seg = (p.segment ?? "").trim();
    if (!seg) continue;
    if (classifySegmentGroup(seg) === group) out.add(seg);
  }
  return [...out];
}

export function isOpenStatus(status: string | null | undefined): boolean {
  const s = (status ?? "").toLocaleLowerCase("tr-TR");
  return !(s.includes("kapal") || s.includes("closed"));
}

export function hasAssignedVessel(p: Project): boolean {
  const raw = (p.vesselPlan?.vesselName ?? "").trim();
  return raw !== "" && raw !== "—" && !/^\d[\d\s,.]*$/.test(raw);
}


export interface GroupCountRow {
  group: VesselGroup;
  count: number;
  pct: number;
  openCount: number;
  commencedCount: number;
  waitingCount: number;
  tonnageMt: number;
  vesselAssignedCount: number;
}

export interface OverviewGroupAggregate {
  total: number;
  openCount: number;
  commencedCount: number;
  waitingCount: number;
  totalTonnageMt: number;
  vesselAssignedCount: number;
  rows: GroupCountRow[];
}

export function aggregateGroups(projects: Project[]): OverviewGroupAggregate {
  interface Acc {
    count: number;
    openCount: number;
    commencedCount: number;
    waitingCount: number;
    tonnageMt: number;
    vesselAssignedCount: number;
  }
  const mk = (): Acc => ({
    count: 0,
    openCount: 0,
    commencedCount: 0,
    waitingCount: 0,
    tonnageMt: 0,
    vesselAssignedCount: 0,
  });
  const perGroup: Record<VesselGroup, Acc> = {
    Asia: mk(),
    Europe: mk(),
    International: mk(),
  };
  const grand = mk();
  for (const p of projects) {
    const acc = perGroup[classifySegmentGroup(p.segment)];
    const open = isOpenStatus(p.status);
    const vs = p.vesselPlan?.vesselStatus;
    const commenced = vs === "Commenced";
    const waiting = vs === "To Be Nominated" || vs === "Nominated";
    const assigned = hasAssignedVessel(p);
    const tRaw = p.vesselPlan?.voyageTotalTonnage;
    const tons =
      typeof tRaw === "number" && Number.isFinite(tRaw) && tRaw > 0
        ? tRaw
        : 0;
    for (const a of [acc, grand]) {
      a.count += 1;
      if (open) a.openCount += 1;
      if (commenced) a.commencedCount += 1;
      if (waiting) a.waitingCount += 1;
      if (assigned) a.vesselAssignedCount += 1;
      a.tonnageMt += tons;
    }
  }
  const total = grand.count;
  return {
    total,
    openCount: grand.openCount,
    commencedCount: grand.commencedCount,
    waitingCount: grand.waitingCount,
    totalTonnageMt: grand.tonnageMt,
    vesselAssignedCount: grand.vesselAssignedCount,
    rows: GROUP_ORDER.map((group) => {
      const a = perGroup[group];
      return {
        group,
        count: a.count,
        pct: total > 0 ? (a.count / total) * 100 : 0,
        openCount: a.openCount,
        commencedCount: a.commencedCount,
        waitingCount: a.waitingCount,
        tonnageMt: a.tonnageMt,
        vesselAssignedCount: a.vesselAssignedCount,
      };
    }),
  };
}


export const VOYAGE_STATUS_META: Array<{ status: string; color: string }> = [
  { status: "To Be Nominated", color: "#f59e0b" },
  { status: "Nominated", color: "#0ea5e9" },
  { status: "Commenced", color: "#22c55e" },
  { status: "Completed", color: "#14b8a6" },
  { status: "Closed", color: "#94a3b8" },
  { status: "Cancelled", color: "#fb7185" },
];

export const OTHER_STATUS_KEY = "Diğer";
const OTHER_STATUS_COLOR = "#64748b";

export interface VoyageStatusRow {
  status: string;
  color: string;
  count: number;
  pct: number;
  clickable: boolean;
}

export interface VoyageStatusAggregate {
  total: number;
  rows: VoyageStatusRow[];
}

export function aggregateVoyageStatuses(
  projects: Project[]
): VoyageStatusAggregate {
  const counts = new Map<string, number>();
  let other = 0;
  const canonical = new Set(VOYAGE_STATUS_META.map((m) => m.status));
  for (const p of projects) {
    const vs = (p.vesselPlan?.vesselStatus ?? "").trim();
    if (vs && canonical.has(vs)) counts.set(vs, (counts.get(vs) ?? 0) + 1);
    else other += 1;
  }
  const total = projects.length;
  const rows: VoyageStatusRow[] = [];
  for (const meta of VOYAGE_STATUS_META) {
    const count = counts.get(meta.status) ?? 0;
    if (count === 0) continue;
    rows.push({
      status: meta.status,
      color: meta.color,
      count,
      pct: total > 0 ? (count / total) * 100 : 0,
      clickable: true,
    });
  }
  if (other > 0) {
    rows.push({
      status: OTHER_STATUS_KEY,
      color: OTHER_STATUS_COLOR,
      count: other,
      pct: total > 0 ? (other / total) * 100 : 0,
      clickable: false,
    });
  }
  return { total, rows };
}


export interface SegmentMatrixRow {
  segment: string;
  counts: Record<VesselGroup, number>;
  total: number;
}

export interface SegmentMatrix {
  rows: SegmentMatrixRow[];
  other: SegmentMatrixRow | null;
  columnTotals: Record<VesselGroup, number>;
  grandTotal: number;
}

export function buildSegmentMatrix(
  projects: Project[],
  maxRows: number = 6
): SegmentMatrix {
  const bySegment = new Map<string, SegmentMatrixRow>();
  const columnTotals: Record<VesselGroup, number> = {
    Asia: 0,
    Europe: 0,
    International: 0,
  };
  for (const p of projects) {
    const segment = (p.segment ?? "").trim() || "—";
    const group = classifySegmentGroup(p.segment);
    let row = bySegment.get(segment);
    if (!row) {
      row = {
        segment,
        counts: { Asia: 0, Europe: 0, International: 0 },
        total: 0,
      };
      bySegment.set(segment, row);
    }
    row.counts[group] += 1;
    row.total += 1;
    columnTotals[group] += 1;
  }
  const sorted = [...bySegment.values()].sort((a, b) => b.total - a.total);
  const rows = sorted.slice(0, maxRows);
  const rest = sorted.slice(maxRows);
  let other: SegmentMatrixRow | null = null;
  if (rest.length > 0) {
    other = {
      segment: `Diğer (${rest.length})`,
      counts: { Asia: 0, Europe: 0, International: 0 },
      total: 0,
    };
    for (const r of rest) {
      for (const g of GROUP_ORDER) other.counts[g] += r.counts[g];
      other.total += r.total;
    }
  }
  return { rows, other, columnTotals, grandTotal: projects.length };
}


export interface GroupSegmentColumn {
  group: VesselGroup;
  rows: Array<{ segment: string; count: number }>;
  otherCount: number;
  total: number;
}

export function buildGroupSegmentColumns(
  projects: Project[],
  maxPerGroup: number = 5
): GroupSegmentColumn[] {
  const perGroup = new Map<VesselGroup, Map<string, number>>();
  for (const g of GROUP_ORDER) perGroup.set(g, new Map());
  for (const p of projects) {
    const segment = (p.segment ?? "").trim() || "—";
    const g = classifySegmentGroup(p.segment);
    const m = perGroup.get(g)!;
    m.set(segment, (m.get(segment) ?? 0) + 1);
  }
  return GROUP_ORDER.map((group) => {
    const entries = [...perGroup.get(group)!.entries()].sort(
      (a, b) => b[1] - a[1]
    );
    const shown = entries.slice(0, maxPerGroup);
    const rest = entries.slice(maxPerGroup);
    const otherCount = rest.reduce((s, [, c]) => s + c, 0);
    const total = entries.reduce((s, [, c]) => s + c, 0);
    return {
      group,
      rows: shown.map(([segment, count]) => ({ segment, count })),
      otherCount,
      total,
    };
  });
}


const WAITING_STATUSES = new Set(["Nominated"]);

export interface WaitingVessel {
  project: Project;
  days: number;
  sinceIso: string;
  reason: string;
}

export function selectWaitingVessels(
  projects: Project[],
  now: Date
): WaitingVessel[] {
  const out: WaitingVessel[] = [];
  for (const p of projects) {
    const status = p.vesselPlan?.vesselStatus;
    if (!status || !WAITING_STATUSES.has(status)) continue;
    if (!hasAssignedVessel(p)) continue;
    const sinceIso = p.projectDate;
    if (!sinceIso) continue;
    const since = new Date(sinceIso).getTime();
    if (!Number.isFinite(since)) continue;
    const days = Math.max(
      0,
      Math.floor((now.getTime() - since) / 86_400_000)
    );
    const opStatus = (p.vesselPlan?.operationStatus ?? "").trim();
    const reason =
      opStatus && opStatus !== "—"
        ? opStatus
        : status === "To Be Nominated"
          ? "Gemi ataması bekleniyor"
          : "Yükleme başlangıcı bekleniyor";
    out.push({ project: p, days, sinceIso, reason });
  }
  out.sort((a, b) => b.days - a.days);
  return out;
}


export function isPaymentPending(status: string | null | undefined): boolean {
  if (isAmountOnly(status)) return true;
  const s = (status ?? "").toLowerCase();
  if (!s) return false;
  return /bekl|pending|waiting/.test(s);
}

export interface PendingPaymentRow {
  projectNo: string;
  label: string;
  amountUsd: number;
  days: number;
  balance: number | null;
  docDate: string | null;
  docDays: number | null;
}

export interface PendingPayments {
  rows: PendingPaymentRow[];
  totalUsd: number;
  count: number;
}

function readStr(r: Record<string, unknown>, k: string): string {
  const v = r[k];
  return typeof v === "string" ? v : v == null ? "" : String(v);
}
function annotatedOrRaw(r: Record<string, unknown>, k: string): string {
  const fv = r[`${k}@OData.Community.Display.V1.FormattedValue`];
  if (typeof fv === "string" && fv.trim()) return fv;
  return readStr(r, k);
}
function daysSinceLatest(
  isos: (string | null | undefined)[],
  now: Date
): number {
  let bestT = -Infinity;
  for (const iso of isos) {
    if (!iso) continue;
    const t = new Date(iso).getTime();
    if (Number.isFinite(t) && t > bestT) bestT = t;
  }
  return bestT === -Infinity
    ? 0
    : Math.max(0, Math.floor((now.getTime() - bestT) / 86_400_000));
}

const SHIP_MILESTONE_KEYS = [
  "mserp_dmodischargeenddate",
  "mserp_dmodischargestartdate",
  "mserp_dmoarrivalconfirmdate",
  "mserp_arrivaldate",
  "mserp_dmodeparturedatebl",
  "mserp_dmoloadenddate",
  "mserp_dmoloadstartdate",
  "mserp_dmonoraccepteddate",
  "mserp_dmoestimatedtimeofarrival",
] as const;

function docAge(raw: string | null | undefined, now: Date): { docDate: string | null; docDays: number | null } {
  const docDate = decodePaymentStatus(raw).docDate;
  if (!docDate) return { docDate: null, docDays: null };
  const t = new Date(docDate).getTime();
  if (!Number.isFinite(t)) return { docDate: null, docDays: null };
  const days = Math.floor((now.getTime() - t) / 86_400_000);
  return { docDate, docDays: days >= 0 ? days : null };
}

export function selectPendingPaymentsFromShips(
  shipRows: Record<string, unknown>[],
  now: Date,
  maxRows: number = 200,
  projectNames: ReadonlyMap<string, string> = new Map()
): PendingPayments {
  const byProj = new Map<string, PendingPaymentRow>();
  const labels = buildVesselLabelLookup(shipRows, projectNames);
  for (const s of shipRows) {
    if (!isPaymentPending(annotatedOrRaw(s, "mserp_dmopaymentstatus"))) continue;
    const projectNo = readStr(s, "mserp_dmoshipprojid").trim();
    if (!projectNo) continue;
    const label = labels.get(projectNo) ?? "";
    const amountRaw = s["mserp_netfreightamount"];
    const amountNum =
      typeof amountRaw === "number" ? amountRaw : Number(amountRaw);
    const amountUsd = Number.isFinite(amountNum) ? amountNum : 0;
    const days = daysSinceLatest(
      SHIP_MILESTONE_KEYS.map((k) => readStr(s, k) || null),
      now
    );
    const statusRaw =
      readStr(s, "mserp_dmopaymentstatus") ||
      annotatedOrRaw(s, "mserp_dmopaymentstatus");
    const balance = parsePaymentBalance(statusRaw);
    const age = docAge(statusRaw, now);
    const prev = byProj.get(projectNo);
    const better =
      !prev ||
      (balance != null && prev.balance == null) ||
      (balance != null && prev.balance != null && balance > prev.balance) ||
      (balance == null && prev.balance == null && days > prev.days);
    if (better) {
      byProj.set(projectNo, { projectNo, label, amountUsd, days, balance, ...age });
    }
  }
  const rows = [...byProj.values()].sort((a, b) => {
    if (a.balance != null && b.balance != null) return b.balance - a.balance;
    if (a.balance != null) return -1;
    if (b.balance != null) return 1;
    return b.days - a.days;
  });
  return {
    rows: rows.slice(0, maxRows),
    totalUsd: rows.reduce((sum, r) => sum + r.amountUsd, 0),
    count: rows.length,
  };
}

function latestMilestoneIso(p: Project): string | null {
  const ms = p.vesselPlan?.milestones;
  if (!ms) return p.projectDate ?? null;
  let best: string | null = null;
  let bestT = -Infinity;
  for (const iso of [
    ms.dpEd,
    ms.dpSd,
    ms.dpNorAccepted,
    ms.dpEta,
    ms.blDate,
    ms.lpEd,
    ms.lpSd,
    ms.lpNorAccepted,
    ms.lpEta,
  ]) {
    if (!iso) continue;
    const t = new Date(iso).getTime();
    if (Number.isFinite(t) && t > bestT) {
      bestT = t;
      best = iso;
    }
  }
  return best ?? p.projectDate ?? null;
}

export function selectPendingPayments(
  projects: Project[],
  now: Date,
  maxRows: number = 7
): PendingPayments {
  const all: PendingPaymentRow[] = [];
  for (const p of projects) {
    if (!isPaymentPending(p.vesselPlan?.paymentStatus)) continue;
    const amountRaw = p.vesselPlan?.netFreightAmount;
    const amountUsd =
      typeof amountRaw === "number" && Number.isFinite(amountRaw)
        ? amountRaw
        : 0;
    const sinceIso = latestMilestoneIso(p);
    const sinceT = sinceIso ? new Date(sinceIso).getTime() : NaN;
    const days = Number.isFinite(sinceT)
      ? Math.max(0, Math.floor((now.getTime() - sinceT) / 86_400_000))
      : 0;
    all.push({
      projectNo: p.projectNo,
      label: voyageDisplayLabel(p),
      amountUsd,
      days,
      balance: parsePaymentBalance(p.vesselPlan?.paymentStatus),
      ...docAge(p.vesselPlan?.paymentStatus, now),
    });
  }
  all.sort((a, b) => {
    if (a.balance != null && b.balance != null) return b.balance - a.balance;
    if (a.balance != null) return -1;
    if (b.balance != null) return 1;
    return b.days - a.days;
  });
  return {
    rows: all.slice(0, maxRows),
    totalUsd: all.reduce((s, r) => s + r.amountUsd, 0),
    count: all.length,
  };
}


export function voyageDisplayLabel(p: Project): string {
  const raw = (p.vesselPlan?.vesselName ?? "").trim();
  if (raw && raw !== "—" && !/^\d[\d\s,.]*$/.test(raw)) return raw;
  return p.projectName;
}
