import type { DataverseClient } from "@/freight/lib/dataverse/client";
import { COMPANY_CODES, COST_CENTER_SET } from "@/freight/lib/definitions/definitionsState";


const COMPANY_SET = "mserp_companyinfocdrentities";


export const REPORT_COMPANIES: readonly string[] = COMPANY_CODES;

export { REPORT_COST_CENTER_LIST } from "@/freight/lib/dataverse/costCenters";
export type { CostCenter } from "@/freight/lib/dataverse/costCenters";

export const REPORT_COST_CENTERS: ReadonlySet<string> = COST_CENTER_SET;

export { isExcludedTransactionText } from "@/freight/lib/dataverse/transactionTextRule";


export type DateBasis = "invoice" | "created";

export interface FixedCostRow {
  companyCode: string;
  companyName: string;
  account: string;
  category: string;
  accountName: string;
  voucher: string;
  description: string;
  invoiceDate: string;
  createdDate: string;
  dayDiff: number;
  createdBy: string;
  costCenter: string;
  party: string;
  amountUsd: number;
}

export interface FixedCostsResult {
  rows: FixedCostRow[];
  scannedVouchers: number;
  fetchedAt: number;
}


export function inFilter(field: string, values: readonly (string | number)[]): string {
  const list = values.map((v) => `'${String(v).replace(/'/g, "''")}'`).join(",");
  return `Microsoft.Dynamics.CRM.In(PropertyName='${field}',PropertyValues=[${list}])`;
}


export function toIsoDate(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export const DATA_START = "2021-12-31";

export function clampRange(
  from: string,
  to: string,
  maxIso: string = toIsoDate(new Date()),
): { from: string; to: string } {
  return {
    from: from < DATA_START ? DATA_START : from > maxIso ? maxIso : from,
    to: to > maxIso ? maxIso : to < DATA_START ? DATA_START : to,
  };
}

export function nextMonthRange(now: Date = new Date()): { from: string; to: string } {
  const y = now.getFullYear();
  const m = now.getMonth();
  return {
    from: toIsoDate(new Date(y, m + 1, 1)),
    to: toIsoDate(new Date(y, m + 2, 0)),
  };
}

export function futureMaxIso(now: Date = new Date()): string {
  return nextMonthRange(now).to;
}

export function currentMonthRange(now: Date = new Date()): { from: string; to: string } {
  return {
    from: toIsoDate(new Date(now.getFullYear(), now.getMonth(), 1)),
    to: toIsoDate(now),
  };
}

export function monthSlices(rawFrom: string, rawTo: string): Array<{ from: string; to: string }> {
  const { from, to } = clampRange(rawFrom, rawTo);
  if (from > to) return [];
  const start = new Date(`${from}T00:00:00`);
  const end = new Date(`${to}T00:00:00`);
  const out: Array<{ from: string; to: string }> = [];
  let cursor = new Date(start.getFullYear(), start.getMonth(), 1);
  while (cursor <= end) {
    const monthEnd = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0);
    out.push({
      from: toIsoDate(cursor > start ? cursor : start),
      to: toIsoDate(monthEnd < end ? monthEnd : end),
    });
    cursor = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1);
  }
  return out;
}

export function dayDiff(fromIso: string, toIso: string): number {
  if (!fromIso || !toIso) return 0;
  const a = Date.parse(`${fromIso}T00:00:00Z`);
  const b = Date.parse(`${toIso}T00:00:00Z`);
  if (Number.isNaN(a) || Number.isNaN(b)) return 0;
  return Math.round((b - a) / 86_400_000);
}


let companyNamesPromise: Promise<Map<string, string>> | null = null;

export function loadCompanyNames(client: DataverseClient): Promise<Map<string, string>> {
  if (!companyNamesPromise) {
    companyNamesPromise = client
      .listAll<{ mserp_dataarea?: string; mserp_namealias?: string; mserp_name?: string }>(
        COMPANY_SET,
        { $select: "mserp_dataarea,mserp_namealias,mserp_name" }
      )
      .then((res) => {
        const map = new Map<string, string>();
        for (const r of res.value) {
          const code = (r.mserp_dataarea ?? "").toUpperCase();
          if (code) map.set(code, r.mserp_namealias || r.mserp_name || code);
        }
        return map;
      })
      .catch((err) => {
        companyNamesPromise = null;
        throw err;
      });
  }
  return companyNamesPromise;
}


export interface FetchProgress {
  ratio: number;
  rows: number;
  phase: "scan" | "parties" | "finalize";
  slicesDone: number;
  sliceCount: number;
  scannedVouchers: number;
}

