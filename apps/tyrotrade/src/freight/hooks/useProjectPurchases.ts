import * as React from "react";
import { getDataverseClient } from "@/freight/lib/dataverse";
import { readCache, writeCache } from "@/freight/lib/storage/entityCache";
import { PURCHASE_COLUMNS } from "@/freight/lib/dataverse/columnOrder";
import { projectInvoiceRows, type InvoiceResult } from "@/freight/lib/dataverse/v2/projectInvoices";
import {
  fetchFlaggedOrderKeys,
  getFinancingPurchIdSet,
} from "@/freight/lib/dataverse/refreshAll";
import {
  PURCHASE_IC_FILTER,
  PURCHASE_SIDE,
  SALES_SIDE,
  internalHalfOrderIds,
} from "@/freight/lib/dataverse/intercompanyPairs";

const ENTITY_SET = "mserp_dmoaivendinvoicetransentities";

export interface UseProjectPurchasesReturn {
  rows: Record<string, unknown>[];
  isFetching: boolean;
  fetchedAt: string | null;
  error: string | null;
}

async function legacyProjectPurchases(projectNo: string): Promise<InvoiceResult> {
  const client = getDataverseClient();
  const [result, flaggedSales] = await Promise.all([
    client.listAll<Record<string, unknown>>(ENTITY_SET, {
      $filter: `mserp_purchtable_etgtryprojid eq '${projectNo}' and (${PURCHASE_IC_FILTER})`,
      $select: PURCHASE_COLUMNS.join(","),
      $count: true,
    }),
    fetchFlaggedOrderKeys(client, SALES_SIDE, [projectNo]).catch(() => new Set<string>()),
  ]);
  const internal = internalHalfOrderIds(result.value, PURCHASE_SIDE, flaggedSales, "mserp_lineamount");
  const value = result.value.filter((r) => !internal.has(String(r.mserp_purchid ?? "")));
  const dropped = result.value.length - value.length;
  return { value, totalCount: result.totalCount === undefined ? undefined : result.totalCount - dropped };
}

export function useProjectPurchases(
  projectNo: string | null | undefined
): UseProjectPurchasesReturn {
  const [isFetching, setIsFetching] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [refreshTick, setRefreshTick] = React.useState(0);

  React.useEffect(() => {
    if (!projectNo) return;
    let cancelled = false;
    setIsFetching(true);
    setError(null);
    (async () => {
      try {
        const result = await projectInvoiceRows(projectNo, "purchase", legacyProjectPurchases);
        if (cancelled) return;
        writeCache(ENTITY_SET, {
          fetchedAt: new Date().toISOString(),
          value: result.value,
          totalCount: result.totalCount,
        });
        setRefreshTick((n) => n + 1);
      } catch (err) {
        if (cancelled) return;
        console.warn(
          `[useProjectPurchases] fetch failed for ${projectNo}:`,
          err
        );
        setError(err instanceof Error ? err.message : String(err));
      } finally {
        if (!cancelled) setIsFetching(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [projectNo]);

  return React.useMemo(() => {
    const cached = readCache<Record<string, unknown>>(ENTITY_SET);
    const all = cached?.value ?? [];
    if (!projectNo) {
      return {
        rows: [],
        isFetching,
        fetchedAt: cached?.fetchedAt ?? null,
        error,
      };
    }
    const projectRows = all.filter(
      (r) => r["mserp_purchtable_etgtryprojid"] === projectNo
    );
    const financingSet = getFinancingPurchIdSet();
    const filtered =
      financingSet.size > 0
        ? projectRows.filter(
            (r) => !financingSet.has(String(r["mserp_purchid"] ?? ""))
          )
        : projectRows;
    return {
      rows: filtered,
      isFetching,
      fetchedAt: cached?.fetchedAt ?? null,
      error,
    };
  }, [projectNo, isFetching, error, refreshTick]);
}
