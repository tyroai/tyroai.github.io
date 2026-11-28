/**
 * Month-resolved realised SALES + PURCHASE aggregation for the E.M Bakış
 * "Monthly Projected × Realized P&L" table (LIVE_PL replica).
 *
 * 🔒 Read-only. Fetches raw customer- + vendor-invoice rows for a scoped
 * set of projects and buckets them by **invoice date month** — the axis
 * Power BI's "Live Realized" measures use (verified: Aug-25 = 174.5M,
 * qty 456,857, matches PBI to 0.08%). This is deliberately DIFFERENT from
 * the per-project realised totals (`salesActualUsd` / `purchaseActualUsd`)
 * the composer produces, which have no month dimension and get bucketed
 * into the project's single execution month.
 *
 * Why raw rows (not a `$apply` groupby): F&O virtual entities reject
 * `groupby` on a datetime field ("Groupby on datetime field is not
 * supported"), so a server-side per-month aggregate isn't possible. The
 * E.M scope is small (~260 projects → ~350 sales rows), so a raw fetch +
 * client-side monthly bucketing is cheap.
 *
 * Same exclusions as the tenant sales/purchase aggregates so the numbers
 * reconcile with the rest of the app:
 *   - intercompany rows dropped server-side (`NON_INTERCOMPANY_FILTER`),
 *     plus the UNFLAGGED half of an internal transfer client-side
 *     (`intercompanyPairs.ts`)
 *   - financing-order rows (`mserp_etgordertype === 'Finansman'`) dropped
 *     client-side via the cached financing sales/purchase ID sets
 *   - item codes starting with "8" dropped (PBI "ItemId does not start
 *     with '8'" — treasury / non-goods lines)
 *
 * FX: each row converts at its OWN invoice date (not the project's
 * execution-date anchor), which is closer to how PBI reports the USD
 * figure per transaction.
 */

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

/** One realised (projectNo × month) aggregate. Serialisable so the whole
 *  array rides the localStorage cache like the other synthetic rollups. */
export interface RealizedByMonthRow {
  /** Project number — join key against the projects cache. */
  projectNo: string;
  /** "YYYY-MM" of the invoice date. */
  monthKey: string;
  /** Σ customer-invoice line amount for this project+month, FX→USD at
   *  each invoice's own date. */
  revenueUsd: number;
  /** Σ invoiced quantity (kg → t) for this project+month. */
  qtyTons: number;
  /** Σ vendor-invoice line amount for this project+month, FX→USD. */
  purchaseUsd: number;
}

/** Synthetic localStorage cache key (not a real Dataverse entity set). */
export const REALIZED_BY_MONTH_CACHE = "realizedByMonth";
/** Aylık tablonun hangi projeler için kurulduğu (kapsam kapısı). */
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

/**
 * Fetch + bucket realised sales & purchase by invoice month for the given
 * projects. Returns a flat `RealizedByMonthRow[]` plus the projids it
 * actually covered (so the consumer can gate on coverage exactly like the
 * expense rollup does).
 */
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

  // Independent (allSettled): customer invoices (revenue + qty) and vendor
  // invoices (purchase). Both intercompany-filtered server-side. If ONE
  // query fails (e.g. an entity/field quirk on the buy side) we still
  // surface the other so realised Revenue/Qty appear — and we log exactly
  // which leg failed instead of killing the whole aggregate.
  const [salesSettled, purchSettled, flaggedSalesSettled, flaggedPurchSettled] = await Promise.allSettled([
    listAllByInChunked<Record<string, unknown>>(
      client,
      SALES_SIDE.entitySet,
      "mserp_etgtryprojid",
      cleanProjids,
      {
        $select:
          "mserp_etgtryprojid,mserp_salesid,mserp_salesname,mserp_invoicedate,mserp_qty,mserp_lineamount,mserp_currencycode,mserp_itemid",
      },
      undefined,
      // SATIŞ: proje istisnası; ALIM (aşağıda): sipariş istisnası.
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
    // Grup içi transferin işaretsiz yarısını bulmak için öteki tarafın
    // işaretli siparişleri (`intercompanyPairs.ts`).
    fetchFlaggedOrderKeys(client, SALES_SIDE, cleanProjids),
    fetchFlaggedOrderKeys(client, PURCHASE_SIDE, cleanProjids),
  ]);
  if (salesSettled.status === "rejected") {
    // eslint-disable-next-line no-console
    console.warn("[realizedByMonth] SALES query failed:", salesSettled.reason);
  }
  if (purchSettled.status === "rejected") {
    // eslint-disable-next-line no-console
    console.warn(
      "[realizedByMonth] PURCHASE query failed:",
      purchSettled.reason
    );
  }
  const salesRes =
    salesSettled.status === "fulfilled" ? salesSettled.value : { value: [] };
  const purchRes =
    purchSettled.status === "fulfilled" ? purchSettled.value : { value: [] };
  // Eşleşme sorgusu düşerse kural uygulanmaz: eski davranış, sessiz değil.
  const flaggedOf = (r: PromiseSettledResult<Set<string>>, leg: string) => {
    if (r.status === "fulfilled") return r.value;
    // eslint-disable-next-line no-console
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

/**
 * Gerçekleşen satış ve alım satırlarını (finansman ve grup içi zaten
 * ayıklanmış, eski kolon adlarıyla) proje × fatura ayına toplar. "8" ile
 * başlayan kalem düşer, kur faturanın kendi tarihinden, miktar kg → t.
 * Eski yol ve yeni fatura satırı entity'si (`v2/realizedByMonthV2.ts`) aynı
 * kuralı buradan kullanır.
 */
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
  for (const r of sales) add(r, "mserp_etgtryprojid", true);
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

/* ─────────── Consumer-side reshape ─────────── */

/** Per-project month map: projectNo → monthKey → {revenue, qty, purchase}. */
export type RealizedByMonthMap = Map<
  string,
  Map<string, { revenueUsd: number; qtyTons: number; purchaseUsd: number }>
>;

/** Rebuild the nested map from the flat cached rows. */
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
