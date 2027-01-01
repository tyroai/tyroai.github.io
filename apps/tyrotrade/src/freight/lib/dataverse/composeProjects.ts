
import type {
  Project,
  ProjectLine,
  VesselPlan,
  VesselMilestones,
  VesselStatus,
  VesselDemurrageNotes,
  Port,
  CostEstimate,
  CostEstimateLine,
  DeliveryMode,
  Incoterm,
  SegmentBudgetYearSummary,
  SegmentBudgetMonthSummary,
} from "./entities";
import { getFormattedValue } from "./formatted";
import {
  lookupPortWithCountry,
  lookupPorts,
  canonicalPortKey,
  getUnresolvedPorts,
} from "@/freight/lib/routing/portCoordinates";
import { selectCorridor } from "@/freight/lib/routing/corridors";
import { toUsdAtDate } from "@/freight/lib/finance/fxRates";
import { erpDay } from "@/freight/lib/erpDate";

export interface ComposeInput {
  projectRows: Record<string, unknown>[];
  shipRows: Record<string, unknown>[];
  lineRows: Record<string, unknown>[];
  expenseAggregateRows: Record<string, unknown>[];
  salesAggregateRows?: Record<string, unknown>[];
  purchaseAggregateRows?: Record<string, unknown>[];
  subProjectRows?: Record<string, unknown>[];
}

export interface ComposeWarnings {
  unresolvedPorts: string[];
  projectsWithoutShipPlan: number;
  projectsWithMissingPort: number;
}

export interface ComposeResult {
  projects: Project[];
  warnings: ComposeWarnings;
}

const FREIGHT_REFS = new Set(["Freight", "Navlun", "Sea Freight", "FREIGHT"]);
const INSURANCE_REFS = new Set(["Insurance", "Sigorta", "INSURANCE"]);
const DUTIES_REFS = new Set([
  "Customs",
  "Duty",
  "Duties",
  "Gümrük",
  "Import Duty",
  "CUSTOMS",
  "DUTY",
]);


export function composeProjects(input: ComposeInput): ComposeResult {
  const {
    projectRows,
    shipRows,
    lineRows,
    expenseAggregateRows,
    salesAggregateRows,
    purchaseAggregateRows,
    subProjectRows,
  } = input;

  const subsByParent = new Map<string, Record<string, unknown>[]>();
  for (const r of subProjectRows ?? []) {
    const parentId = readString(r, "mserp_projid");
    if (!parentId) continue;
    const list = subsByParent.get(parentId);
    if (list) list.push(r);
    else subsByParent.set(parentId, [r]);
  }

  const shipByProjid = new Map<string, Record<string, unknown>>();
  for (const r of shipRows) {
    const id = readString(r, "mserp_dmoshipprojid");
    if (id && !shipByProjid.has(id)) shipByProjid.set(id, r);
  }

  const linesByProjid = new Map<string, Record<string, unknown>[]>();
  for (const r of lineRows) {
    const id = readString(r, "mserp_projid");
    if (!id) continue;
    const list = linesByProjid.get(id);
    if (list) list.push(r);
    else linesByProjid.set(id, [r]);
  }

  const expensesByProjid = new Map<string, Record<string, unknown>[]>();
  for (const r of expenseAggregateRows) {
    const id = readString(r, "projectNo");
    if (!id) continue;
    const list = expensesByProjid.get(id);
    if (list) list.push(r);
    else expensesByProjid.set(id, [r]);
  }

  const salesByProjid = new Map<
    string,
    {
      byCurrency: Record<string, number>;
      usd: number;
      count: number;
      qtyKg: number;
    }
  >();
  for (const r of salesAggregateRows ?? []) {
    const pid = readString(r, "mserp_extdmoprojid");
    if (!pid) continue;
    const cur = readString(r, "mserp_currencycode") || "USD";
    const total = num(r["total"]);
    const cnt = num(r["cnt"]);
    const qty = num(r["qty"]);
    let entry = salesByProjid.get(pid);
    if (!entry) {
      entry = { byCurrency: {}, usd: 0, count: 0, qtyKg: 0 };
      salesByProjid.set(pid, entry);
    }
    entry.byCurrency[cur] = (entry.byCurrency[cur] ?? 0) + total;
    if (cur === "USD") entry.usd += total;
    entry.count += cnt;
    entry.qtyKg += qty;
  }

  const purchaseByProjid = new Map<
    string,
    { byCurrency: Record<string, number>; usd: number; count: number }
  >();
  for (const r of purchaseAggregateRows ?? []) {
    const pid = readString(r, "mserp_purchtable_etgtryprojid");
    if (!pid) continue;
    const cur = readString(r, "mserp_currencycode") || "USD";
    const total = num(r["total"]);
    const cnt = num(r["cnt"]);
    let entry = purchaseByProjid.get(pid);
    if (!entry) {
      entry = { byCurrency: {}, usd: 0, count: 0 };
      purchaseByProjid.set(pid, entry);
    }
    entry.byCurrency[cur] = (entry.byCurrency[cur] ?? 0) + total;
    if (cur === "USD") entry.usd += total;
    entry.count += cnt;
  }


  let projectsWithoutShipPlan = 0;
  let projectsWithMissingPort = 0;

  const buildProject = (
    parent: Record<string, unknown>,
    sub: Record<string, unknown> | null
  ): Project => {
    const parentProjid = readString(parent, "mserp_projid");
    const subProjid = sub ? readString(sub, "mserp_subprojectid") : "";
    const entityId = sub ? subProjid : parentProjid;

    const ship = entityId ? shipByProjid.get(entityId) : undefined;
    const loadedOf = (id: string) => num(shipByProjid.get(id)?.["mserp_cargoquantity"]);
    const shipped = sub ? (subsByParent.get(parentProjid) ?? []).reduce((a, s) => a + loadedOf(readString(s, "mserp_subprojectid")), 0) : 0;
    const linesRaw = sub
      ? (linesByProjid.get(parentProjid) ?? []).map((l) => ({ ...l, mserp_qty: shipped > 0 ? (num(l["mserp_qty"]) * loadedOf(subProjid)) / shipped : 0 }))
      : entityId
      ? linesByProjid.get(entityId) ?? []
      : [];
    const expensesRaw = entityId
      ? expensesByProjid.get(entityId) ?? []
      : [];

    const projectLines = linesRaw.map(toProjectLine);
    const projectNameForVessel = sub
      ? readString(sub, "mserp_description") || readString(parent, "mserp_projname") || ""
      : readString(parent, "mserp_projname") || "";
    const vesselPlan = ship
      ? toVesselPlan(ship, projectNameForVessel)
      : undefined;
    const projectTons = computeProjectTons(vesselPlan, projectLines);
    const costEstimateLines =
      expensesRaw.length > 0
        ? toCostEstimateLines(expensesRaw, projectTons)
        : undefined;
    const costEstimate = costEstimateLines
      ? toCostEstimate(costEstimateLines)
      : undefined;

    if (!ship) projectsWithoutShipPlan++;
    if (
      vesselPlan &&
      (vesselPlan.loadingPort.lat === 0 ||
        vesselPlan.dischargePort.lat === 0 ||
        vesselPlan.loadingPort.lon === 0 ||
        vesselPlan.dischargePort.lon === 0)
    ) {
      projectsWithMissingPort++;
    }

    const currency = normaliseCurrency(readString(parent, "mserp_currencycode"));

    if (vesselPlan && currency === "USD" && projectLines.length > 0) {
      const sum = projectLines.reduce(
        (acc, l) => acc + (l.quantityKg / 1000) * l.unitPrice,
        0
      );
      if (sum > 0) vesselPlan.cargoValueUsd = Math.round(sum);
    }

    const segment = readString(parent, "mserp_dmoprojectsegment") || null;

    const projectDate = sub
      ? isoDate(sub["mserp_startdate"]) ??
        isoDate(parent["mserp_contractdate"]) ??
        ""
      : isoDate(parent["mserp_contractdate"]) ?? "";

    const operationPeriod = sub
      ? isoDate(sub["mserp_enddate"]) ?? isoDate(parent["mserp_executionperiod"])
      : isoDate(parent["mserp_executionperiod"]);

    const fxAnchorDate = projectDate || operationPeriod || "";

    const salesEntry = entityId ? salesByProjid.get(entityId) : undefined;
    const salesActualUsd = salesEntry
      ? Math.round(sumCurrencyMapToUsd(salesEntry.byCurrency, fxAnchorDate))
      : undefined;
    const salesActualByCurrency = salesEntry
      ? Object.fromEntries(
          Object.entries(salesEntry.byCurrency).map(([k, v]) => [
            k,
            Math.round(v),
          ])
        )
      : undefined;
    const salesActualInvoiceCount = salesEntry?.count;
    const salesActualQtyTons = salesEntry
      ? Math.round(salesEntry.qtyKg / 1000)
      : undefined;

    const purchaseEntry = entityId
      ? purchaseByProjid.get(entityId)
      : undefined;
    const purchaseActualUsd = purchaseEntry
      ? Math.round(sumCurrencyMapToUsd(purchaseEntry.byCurrency, fxAnchorDate))
      : undefined;
    const purchaseActualByCurrency = purchaseEntry
      ? Object.fromEntries(
          Object.entries(purchaseEntry.byCurrency).map(([k, v]) => [
            k,
            Math.round(v),
          ])
        )
      : undefined;

    const segmentBudgets: SegmentBudgetYearSummary[] | undefined = undefined;
    const segmentBudgetsByMonth: SegmentBudgetMonthSummary[] | undefined =
      undefined;

    const projectName = sub
      ? readString(sub, "mserp_description") ||
        readString(parent, "mserp_projname") ||
        entityId ||
        "(adsız)"
      : readString(parent, "mserp_projname") || entityId || "(adsız)";

    const deliveryMode = sub
      ? normaliseDeliveryModeFromSub(sub) || normaliseDeliveryMode(parent)
      : normaliseDeliveryMode(parent);
    const incoterm = sub
      ? normaliseIncotermFromSub(sub) || normaliseIncoterm(parent)
      : normaliseIncoterm(parent);


    const project: Project = {
      projectNo: entityId || `unknown-${Math.random().toString(36).slice(2, 8)}`,
      projectName,
      projectGroup: readString(parent, "mserp_projgroupid") || "Minerals",
      traderNo: readString(parent, "mserp_traderid") || "",
      mainTraderNo: readString(parent, "mserp_maintraderid") || "",
      customerAccount: sub
        ? readString(sub, "mserp_custaccount") ||
          readString(sub, "mserp_vendaccount") ||
          readString(parent, "mserp_vendaccount") ||
          null
        : readString(parent, "mserp_vendaccount") || null,
      description:
        getFormattedValue(parent, "mserp_vendaccountdescription") ?? null,
      currency,
      tradeType: readString(parent, "mserp_projtradetypeid") || "Trading",
      segment,
      deliveryMode,
      incoterm,
      status:
        getFormattedValue(parent, "mserp_status") ||
        readString(parent, "mserp_status") ||
        "Açık",
      workflowStatus:
        getFormattedValue(parent, "mserp_workflowstatus") ||
        readString(parent, "mserp_workflowstatus") ||
        "Gönderilmedi",
      projectDate,
      organic: undefined,
      transactionDirection: null,
      operationPeriod,
      vesselPlan,
      lines: projectLines,
      costEstimate,
      costEstimateLines,
      actualCost: undefined,
      salesActualUsd,
      salesActualByCurrency,
      salesActualInvoiceCount,
      salesActualQtyTons,
      purchaseActualUsd,
      purchaseActualByCurrency,
      segmentBudgets,
      segmentBudgetsByMonth,
    };

    return project;
  };

  const projects: Project[] = [];
  for (const parent of projectRows) {
    const parentId = readString(parent, "mserp_projid");
    const subs = parentId ? subsByParent.get(parentId) : undefined;
    if (subs && subs.length > 0) {
      for (const sub of subs) {
        projects.push(buildProject(parent, sub));
      }
    } else {
      projects.push(buildProject(parent, null));
    }
  }

  projects.sort((a, b) => {
    if (!a.projectDate && !b.projectDate) return 0;
    if (!a.projectDate) return 1;
    if (!b.projectDate) return -1;
    return b.projectDate.localeCompare(a.projectDate);
  });

  return {
    projects,
    warnings: {
      unresolvedPorts: getUnresolvedPorts(),
      projectsWithoutShipPlan,
      projectsWithMissingPort,
    },
  };
}


const VESSEL_NAME_RE =
  /\b(?:MV|M\/V|M\/T)[ \-/]+([A-Z][A-Z0-9 \-]{1,30})/i;

function extractVesselFromProjectName(name: string): string | null {
  if (!name) return null;
  const matches = [...name.matchAll(new RegExp(VESSEL_NAME_RE, "gi"))];
  if (matches.length === 0) return null;
  const m = matches[matches.length - 1];
  let v = m[1].trim().replace(/^[\s\-/.,]+|[\s\-/.,]+$/g, "").toUpperCase();
  v = v.split(/\s{2,}|\s*-\s*|\/|\(/)[0].trim();
  return v ? v.slice(0, 32) : null;
}

function toVesselPlan(
  s: Record<string, unknown>,
  projectName: string = ""
): VesselPlan {
  const lpName = readString(s, "mserp_dmoloadingport");
  const lpCountry = readString(s, "mserp_loadingcountryregionid");
  const dpName = readString(s, "mserp_dmodischargeport");
  const dpCountry = readString(s, "mserp_dischargecountryregionid");

  const lp =
    lookupPortWithCountry(lpName, lpCountry) ?? fallbackPort(lpName, lpCountry);

  const dpStops = lookupPorts(dpName);
  const dp =
    dpStops.length > 0
      ? dpStops[dpStops.length - 1]
      : fallbackPort(dpName, dpCountry);
  const dischargeStops = dpStops.length > 1 ? dpStops : undefined;

  const waypoints = selectCorridor(
    canonicalPortKey(lpName),
    canonicalPortKey(dp.name),
    [lp.lon, lp.lat],
    [dp.lon, dp.lat]
  );

  const planned = num(s["mserp_cargoquantity"]);
  const actual = num(s["mserp_outturnquantity"]) || planned;

  const milestones: VesselMilestones = {
    lpEta: isoDate(s["mserp_dmoestimatedtimeofarrival"]),
    lpNorAccepted: isoDate(s["mserp_dmonoraccepteddate"]),
    lpSd: isoDate(s["mserp_dmoloadstartdate"]),
    lpEd: isoDate(s["mserp_dmoloadenddate"]),
    blDate: isoDate(s["mserp_dmodeparturedatebl"]),
    dpEta: isoDate(s["mserp_arrivaldate"]),
    dpNorAccepted: isoDate(s["mserp_dmoarrivalconfirmdate"]),
    dpSd: isoDate(s["mserp_dmodischargestartdate"]),
    dpEd: isoDate(s["mserp_dmodischargeenddate"]),
  };

  const supplier =
    readString(s, "mserp_dmoseller") ||
    readString(s, "mserp_charterepartyname") ||
    "";

  const description = readVesselDescription(s);
  const demurrage = readDemurrageNotes(s);
  const FRIENDLY_NULL_SENTINELS = new Set([
    "",
    "0",
    "null",
    "(0 - null)",
    "0 - null",
    "—",
    "-",
  ]);
  const isUsefulFriendly = (raw: string, allowNumeric: boolean): boolean => {
    const trimmed = raw.trim();
    if (trimmed.length === 0) return false;
    if (FRIENDLY_NULL_SENTINELS.has(trimmed.toLowerCase())) return false;
    if (!allowNumeric && /^\d+$/.test(trimmed)) return false;
    return true;
  };
  const pickFriendly = (key: string): string | null => {
    const fv = getFormattedValue(s, key);
    if (fv && isUsefulFriendly(fv, true)) return fv.trim();
    const raw = readString(s, key);
    return isUsefulFriendly(raw, false) ? raw.trim() : null;
  };
  const companyId = pickFriendly("mserp_companyid");
  const deliveryTerm = pickFriendly("mserp_dlvtermid");
  const paymentTerm = pickFriendly("mserp_paymtermid");
  const paymentSchedule = pickFriendly("mserp_paymentsched");
  const paymentStatus = pickFriendly("mserp_dmopaymentstatus");
  const rowId = readString(s, "mserp_dmoaiprojectshiprelationentityid") || null;
  const voyageType = pickFriendly("mserp_dmoexpenseprojecttype");
  const netFreightAmount = num(s["mserp_netfreightamount"]);

  const isUsableVesselString = (v: string | undefined | null): v is string =>
    !!v &&
    v.trim().length > 0 &&
    !/^\d[\d\s,.]*$/.test(v.trim());
  const vesselCandidates = [
    readString(s, "mserp_vesselname"),
    getFormattedValue(s, "mserp_vessel"),
    readString(s, "mserp_vesselnameid"),
    readString(s, "mserp_shipname"),
  ];
  const fromCandidates = vesselCandidates.find(isUsableVesselString);
  const fromTitle = fromCandidates
    ? null
    : extractVesselFromProjectName(projectName);
  const vesselName = fromCandidates ?? fromTitle ?? "—";

  const imoRaw = readString(s, "mserp_imonumber").trim();
  const imoNumber = imoRaw.length > 0 ? imoRaw : null;

  return {
    vesselName,
    imoNumber,
    fixtureId: readString(s, "mserp_assignmentid") || "",
    voyage:
      Number(readString(s, "mserp_vesselvoyagenumber") || "1") || 1,
    vesselStatus: normaliseVesselStatus(s),
    operationStatus: readString(s, "mserp_dmoshipmentstatus") || "",
    supplier,
    buyer: readString(s, "mserp_dmobuyer") || "",
    cargoProduct: readString(s, "mserp_dmocargogoods") || "",
    voyageTotalTonnage: planned,
    actualQuantity: actual,
    cargoValueUsd: undefined,
    loadingPort: lp,
    dischargePort: dp,
    dischargeStops,
    waypoints,
    milestones,
    heroImageUrl: undefined,
    description,
    demurrage,
    companyId,
    deliveryTerm,
    paymentTerm,
    paymentSchedule,
    paymentStatus,
    rowId,
    voyageType,
    netFreightAmount: netFreightAmount > 0 ? netFreightAmount : undefined,
    loadingDays: positiveOrNull(num(s["mserp_loadingtime"])),
    evacuationDays: positiveOrNull(num(s["mserp_evacuationtime"])),
    transferDays: positiveOrNull(num(s["mserp_transfertime"])),
  };
}

function readVesselDescription(s: Record<string, unknown>): string | null {
  const raw = readString(s, "mserp_dmodescription").trim();
  if (raw.length === 0) return null;
  const lower = raw.toLowerCase();
  if (lower === "-" || lower === "—" || lower === "null") return null;
  return raw;
}

function readDemurrageNotes(
  s: Record<string, unknown>
): VesselDemurrageNotes | undefined {
  const NULL_SENTINELS = new Set([
    "",
    "0",
    "null",
    "(0 - null)",
    "0 - null",
    "—",
    "-",
  ]);
  const pickText = (key: string): string | null => {
    const raw = readString(s, key).trim();
    if (raw.length === 0) return null;
    if (NULL_SENTINELS.has(raw.toLowerCase())) return null;
    if (/^\d+$/.test(raw)) return null;
    return raw;
  };

  const notes: VesselDemurrageNotes = {
    loadingDescription: pickText("mserp_dmodemurragereasondesc"),
    dischargeDescription: pickText("mserp_dmodischargedemurragedesc"),
  };

  const hasAny = notes.loadingDescription || notes.dischargeDescription;
  return hasAny ? notes : undefined;
}

function normaliseVesselStatus(
  s: Record<string, unknown>
): VesselStatus | undefined {
  const fv =
    getFormattedValue(s, "mserp_voyagestatus") ||
    getFormattedValue(s, "mserp_dmoshipmentstatus") ||
    readString(s, "mserp_voyagestatus") ||
    "";
  if (!fv) return undefined;
  if (/^[12]\d{8}$/.test(fv.trim())) return "To Be Nominated";
  const u = fv.toLowerCase();

  if (u.includes("cancel") || u.includes("iptal")) return "Cancelled";
  if (u.includes("to be nominat") || u.includes("atanacak"))
    return "To Be Nominated";
  if (u.includes("nominat") || u.includes("atan")) return "Nominated";
  if (
    u.includes("closed") ||
    u.includes("kapali") ||
    u.includes("kapalı")
  ) {
    return "Closed";
  }
  if (
    u.includes("complet") ||
    u.includes("tamamlan") ||
    u.includes("discharged") ||
    u.includes("bosaltıld") ||
    u.includes("boşaltıld")
  ) {
    return "Completed";
  }
  if (
    u.includes("commen") ||
    u.includes("baslad") ||
    u.includes("başlad") ||
    u.includes("active") ||
    u.includes("progress") ||
    u.includes("loading") ||
    u.includes("yukle") ||
    u.includes("transit") ||
    u.includes("yolda")
  ) {
    return "Commenced";
  }
  return undefined;
}


function toProjectLine(r: Record<string, unknown>): ProjectLine {
  const itemCode = readString(r, "mserp_itemid");
  return {
    itemCode,
    productName: itemCode,
    quantityKg: num(r["mserp_qty"]),
    unit: readString(r, "mserp_unitid") || "KG",
    unitPrice: num(r["mserp_unitprice"]),
    purchasePrice: num(r["mserp_salesprice"]),
    currency: readString(r, "mserp_currencycode") || "USD",
    level1: readString(r, "mserp_extproductlevel01"),
    level2: readString(r, "mserp_extproductlevel02"),
    level3: readString(r, "mserp_extproductlevel03"),
    qualityClass: readString(r, "mserp_qualitycategoryid"),
  };
}


function computeProjectTons(
  vesselPlan: VesselPlan | undefined,
  lines: ProjectLine[]
): number {
  const voyage = vesselPlan?.voyageTotalTonnage ?? 0;
  if (voyage > 0) return voyage;
  const totalQty = lines.reduce((acc, l) => acc + l.quantityKg, 0);
  return totalQty > 0 ? totalQty / 1000 : 0;
}


function toCostEstimateLines(
  aggregateRows: Record<string, unknown>[],
  tons: number
): CostEstimateLine[] {
  const lines: CostEstimateLine[] = [];
  for (const r of aggregateRows) {
    const code = readString(r, "expenseTypeCode").trim();
    const label = readString(r, "expenseTypeLabel").trim();
    const name = (label || code || "Diğer").trim();
    const unitPriceUsd = num(r["totalUnitUsd"]);
    lines.push({
      name,
      code: code || undefined,
      unitPriceUsd,
      tons,
      totalUsd: unitPriceUsd * tons,
    });
  }
  return lines;
}


function toCostEstimate(lines: CostEstimateLine[]): CostEstimate {
  let freight = 0;
  let insurance = 0;
  let duties = 0;
  let other = 0;
  for (const l of lines) {
    if (!l.totalUsd) continue;
    if (FREIGHT_REFS.has(l.name)) freight += l.totalUsd;
    else if (INSURANCE_REFS.has(l.name)) insurance += l.totalUsd;
    else if (DUTIES_REFS.has(l.name)) duties += l.totalUsd;
    else other += l.totalUsd;
  }
  const totalUsd = freight + insurance + duties + other;
  return {
    freightUsd: Math.round(freight),
    insuranceUsd: Math.round(insurance),
    dutiesUsd: Math.round(duties),
    otherUsd: Math.round(other),
    totalUsd: Math.round(totalUsd),
  };
}


function readString(row: Record<string, unknown>, key: string): string {
  const v = row[key];
  if (typeof v === "string") return v;
  if (typeof v === "number") return String(v);
  return "";
}

function num(v: unknown): number {
  if (typeof v === "number") return Number.isFinite(v) ? v : 0;
  if (typeof v === "string" && v.trim()) {
    const n = Number(v);
    return Number.isFinite(n) ? n : 0;
  }
  return 0;
}

function sumCurrencyMapToUsd(
  byCurrency: Record<string, number>,
  fxDate: string
): number {
  let usd = 0;
  for (const [cur, amount] of Object.entries(byCurrency)) {
    usd += toUsdAtDate(amount, cur, fxDate);
  }
  return usd;
}

function positiveOrNull(v: number): number | null {
  return Number.isFinite(v) && v > 0 ? v : null;
}

const isoDate = erpDay;

function normaliseDeliveryMode(p: Record<string, unknown>): DeliveryMode {
  const fv = getFormattedValue(p, "mserp_dlvmode") || readString(p, "mserp_dlvmode");
  if (!fv) return "Gemi";
  const u = fv.toLowerCase();
  if (u.includes("kara") || u.includes("road") || u.includes("truck")) return "Kara";
  if (u.includes("konteyner") || u.includes("container")) return "Konteyner";
  if (u.includes("demir")) return "Demiryolu";
  if (u.includes("hava")) return "Hava";
  return "Gemi";
}

function normaliseDeliveryModeFromSub(
  sub: Record<string, unknown>
): DeliveryMode | null {
  const fv =
    getFormattedValue(sub, "mserp_dlvmodeid") ||
    readString(sub, "mserp_dlvmodeid");
  if (!fv) return null;
  const u = fv.toLowerCase();
  if (u.includes("kara") || u.includes("road") || u.includes("truck")) return "Kara";
  if (u.includes("konteyner") || u.includes("container")) return "Konteyner";
  if (u.includes("demir")) return "Demiryolu";
  if (u.includes("hava")) return "Hava";
  return "Gemi";
}

function normaliseCurrency(raw: string): "USD" | "EUR" | "TRY" {
  if (raw === "USD" || raw === "EUR" || raw === "TRY") return raw;
  return "USD";
}

function normaliseIncoterm(p: Record<string, unknown>): Incoterm {
  const raw =
    getFormattedValue(p, "mserp_dlvterm") || readString(p, "mserp_dlvterm");
  if (!raw) return "FOB";
  const u = raw.toUpperCase();
  if (u.includes("FOB")) return "FOB";
  if (u.includes("CIF")) return "CIF";
  if (u.includes("CFR")) return "CFR";
  if (u.includes("DAP")) return "DAP";
  if (u.includes("DDP")) return "DDP";
  if (u.includes("EXW")) return "EXW";
  return raw as Incoterm;
}

function normaliseIncotermFromSub(
  sub: Record<string, unknown>
): Incoterm | null {
  const raw =
    getFormattedValue(sub, "mserp_dlvtermid") ||
    readString(sub, "mserp_dlvtermid");
  if (!raw) return null;
  const u = raw.toUpperCase();
  if (u.includes("FOB")) return "FOB";
  if (u.includes("CIF")) return "CIF";
  if (u.includes("CFR")) return "CFR";
  if (u.includes("DAP")) return "DAP";
  if (u.includes("DDP")) return "DDP";
  if (u.includes("EXW")) return "EXW";
  return raw as Incoterm;
}

function fallbackPort(name: string, country: string): Port {
  return { name: name || "—", country: country || "—", lat: 0, lon: 0 };
}
