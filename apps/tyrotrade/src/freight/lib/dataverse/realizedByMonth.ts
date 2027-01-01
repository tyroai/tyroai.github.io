
import type { DataverseClient } from "@/freight/lib/dataverse/client";
import {
  fetchFlaggedOrderKeys,
  listAllByInChunked,
  salesIntercompanyFilter,
  getFinancingSalesIdSet,
  getFinancingPurchIdSet,
} from "@/freight/lib/dataverse/refreshAll";
import {
  PURCHASE_IC_FILTER,
  PURCHASE_SIDE,
  SALES_SIDE,
  internalHalfOrderIds,
} from "@/freight/lib/dataverse/intercompanyPairs";
import { toUsdAtDate } from "@/freight/lib/finance/fxRates";

export interface RealizedByMonthRow {
  projectNo: string;
  monthKey: string;
  revenueUsd: number;
  qtyTons: number;
  purchaseUsd: number;
}

export const REALIZED_BY_MONTH_CACHE = "realizedByMonth";
export const REALIZED_BY_MONTH_SCOPE_CACHE = "realizedByMonthScope";

function monthKeyOf(iso: unknown): string | null {
  if (typeof iso !== "string" || iso.length < 7) return null;
  const s = iso.slice(0, 7);
  return /^\d{4}-\d{2}$/.test(s) ? s : null;
}

function num(v: unknown): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

export async function fetchRealizedByMonthForProjects(
  client: DataverseClient,
  projids: string[]
): Promise<{ rows: RealizedByMonthRow[]; computedProjids: string[] }> {
  const cleanProjids = Array.from(
    new Set(projids.map((p) => p.trim()).filter(Boolean))
  );
  if (cleanProjids.length === 0) return { rows: [], computedProjids: [] };

  const financingSales = getFinancingSalesIdSet();
  const financingPurch = getFinancingPurchIdSet();

  const [salesSettled, purchSettled, flaggedSalesSettled, flaggedPurchSettled] = await Promise.allSettled([
    listAllByInChunked<Record<string, unknown>>(
      client,
      SALES_SIDE.entitySet,
      "mserp_extdmoprojid",
      cleanProjids,
      {
        $select:
          "mserp_extdmoprojid,mserp_salesid,mserp_salesname,mserp_invoicedate,mserp_qty,mserp_lineamount,mserp_currencycode,mserp_itemid",
      },
      undefined,
      salesIntercompanyFilter(cleanProjids)
    ),
    listAllByInChunked<Record<string, unknown>>(
      client,
      PURCHASE_SIDE.entitySet,
      "mserp_purchtable_etgtryprojid",
      cleanProjids,
      {
        $select:
          "mserp_purchtable_etgtryprojid,mserp_purchid,mserp_purchtable_purchname,mserp_invoicedate,mserp_lineamount,mserp_currencycode,mserp_itemid",
      },
      undefined,
      PURCHASE_IC_FILTER
    ),
    fetchFlaggedOrderKeys(client, SALES_SIDE, cleanProjids),
    fetchFlaggedOrderKeys(client, PURCHASE_SIDE, cleanProjids),
  ]);
  if (salesSettled.status === "rejected") {
    console.warn("[realizedByMonth] SALES query failed:", salesSettled.reason);
  }
  if (purchSettled.status === "rejected") {
    console.warn(
      "[realizedByMonth] PURCHASE query failed:",
      purchSettled.reason
    );
  }
  const salesRes =
    salesSettled.status === "fulfilled" ? salesSettled.value : { value: [] };
  const purchRes =
    purchSettled.status === "fulfilled" ? purchSettled.value : { value: [] };
  const flaggedOf = (r: PromiseSettledResult<Set<string>>, leg: string) => {
    if (r.status === "fulfilled") return r.value;
    console.warn(`[realizedByMonth] ${leg} intercompany eşleşmesi alınamadı:`, r.reason);
    return new Set<string>();
  };
  const internalSales = internalHalfOrderIds(
    salesRes.value, SALES_SIDE, flaggedOf(flaggedPurchSettled, "PURCHASE"), "mserp_lineamount"
  );
  const internalPurch = internalHalfOrderIds(
    purchRes.value, PURCHASE_SIDE, flaggedOf(flaggedSalesSettled, "SALES"), "mserp_lineamount"
  );

  const sales = salesRes.value.filter((r) => {
    const id = String(r.mserp_salesid ?? "");
    return !financingSales.has(id) && !internalSales.has(id);
  });
  const purchases = purchRes.value.filter((r) => {
    const id = String(r.mserp_purchid ?? "");
    return !financingPurch.has(id) && !internalPurch.has(id);
  });
  const rows = bucketRealizedByMonth(sales, purchases);
  return { rows, computedProjids: cleanProjids };
}

export function bucketRealizedByMonth(
  sales: Record<string, unknown>[],
  purchases: Record<string, unknown>[]
): RealizedByMonthRow[] {
  const agg = new Map<string, { revenueUsd: number; qtyTons: number; purchaseUsd: number }>();
  const add = (r: Record<string, unknown>, projField: string, isSale: boolean) => {
    if (String(r.mserp_itemid ?? "").startsWith("8")) return;
    const projectNo = String(r[projField] ?? "").trim();
    const monthKey = monthKeyOf(r.mserp_invoicedate);
    if (!projectNo || !monthKey) return;
    const key = `${projectNo}|${monthKey}`;
    const entry = agg.get(key) ?? { revenueUsd: 0, qtyTons: 0, purchaseUsd: 0 };
    agg.set(key, entry);
    const usd = toUsdAtDate(
      num(r.mserp_lineamount),
      String(r.mserp_currencycode ?? "USD"),
      String(r.mserp_invoicedate ?? "").slice(0, 10)
    );
    if (isSale) {
      entry.revenueUsd += usd;
      entry.qtyTons += num(r.mserp_qty) / 1000;
    } else {
      entry.purchaseUsd += usd;
    }
  };
  for (const r of sales) add(r, "mserp_extdmoprojid", true);
  for (const r of purchases) add(r, "mserp_purchtable_etgtryprojid", false);
  const rows: RealizedByMonthRow[] = [];
  for (const [key, e] of agg) {
    const [projectNo, monthKey] = key.split("|");
    rows.push({
      projectNo,
      monthKey,
      revenueUsd: Math.round(e.revenueUsd),
      qtyTons: Math.round(e.qtyTons),
      purchaseUsd: Math.round(e.purchaseUsd),
    });
  }
  return rows;
}


export type RealizedByMonthMap = Map<
  string,
  Map<string, { revenueUsd: number; qtyTons: number; purchaseUsd: number }>
>;

export function indexRealizedByMonth(
  rows: RealizedByMonthRow[]
): RealizedByMonthMap {
  const map: RealizedByMonthMap = new Map();
  for (const r of rows) {
    let byMonth = map.get(r.projectNo);
    if (!byMonth) {
      byMonth = new Map();
      map.set(r.projectNo, byMonth);
    }
    byMonth.set(r.monthKey, {
      revenueUsd: r.revenueUsd,
      qtyTons: r.qtyTons,
      purchaseUsd: r.purchaseUsd,
    });
  }
  return map;
}
