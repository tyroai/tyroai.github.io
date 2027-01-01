import * as React from "react";
import { getDataverseClient } from "@/freight/lib/dataverse";
import { readCache, writeCache } from "@/freight/lib/storage/entityCache";
import { SALES_COLUMNS } from "@/freight/lib/dataverse/columnOrder";
import { projectInvoiceRows, type InvoiceResult } from "@/freight/lib/dataverse/v2/projectInvoices";
import {
  fetchFlaggedOrderKeys,
  getFinancingSalesIdSet,
  salesIntercompanyFilter,
} from "@/freight/lib/dataverse/refreshAll";
import {
  PURCHASE_SIDE,
  SALES_SIDE,
  internalHalfOrderIds,
} from "@/freight/lib/dataverse/intercompanyPairs";

const ENTITY_SET = "mserp_dmoaicustinvoicetransentities";

export interface UseProjectInvoicesReturn {
  invoices: Record<string, unknown>[];
  isFetching: boolean;
  fetchedAt: string | null;
}

const inflight = new Map<string, Promise<InvoiceResult>>();

function fetchProjectInvoices(projectNo: string): Promise<InvoiceResult> {
  const running = inflight.get(projectNo);
  if (running) return running;

  const request = projectInvoiceRows(projectNo, "sales", legacyProjectInvoices).finally(() => {
    inflight.delete(projectNo);
  });

  inflight.set(projectNo, request);
  return request;
}

function legacyProjectInvoices(projectNo: string): Promise<InvoiceResult> {
  return (async () => {
    const client = getDataverseClient();
    const [result, flaggedPurch] = await Promise.all([
      client.listAll<Record<string, unknown>>(ENTITY_SET, {
        $filter: `mserp_extdmoprojid eq '${projectNo}' and (${salesIntercompanyFilter([projectNo])})`,
        $select: SALES_COLUMNS.join(","),
        $orderby: "mserp_invoicedate desc",
        $count: true,
      }),
      fetchFlaggedOrderKeys(client, PURCHASE_SIDE, [projectNo]).catch(
        () => new Set<string>()
      ),
    ]);
    const internal = internalHalfOrderIds(
      result.value, SALES_SIDE, flaggedPurch, "mserp_lineamount"
    );
    const value = result.value.filter(
      (r) => !internal.has(String(r.mserp_salesid ?? ""))
    );
    const dropped = result.value.length - value.length;
    const totalCount =
      result.totalCount === undefined ? undefined : result.totalCount - dropped;
    return { value, totalCount };
  })();
}

export function useProjectInvoices(
  projectNo: string | null | undefined
): UseProjectInvoicesReturn {
  const [isFetching, setIsFetching] = React.useState(false);
  const [refreshTick, setRefreshTick] = React.useState(0);

  React.useEffect(() => {
    if (!projectNo) return;
    let cancelled = false;
    setIsFetching(true);
    fetchProjectInvoices(projectNo)
      .then((result) => {
        if (cancelled) return;
        writeCache(ENTITY_SET, {
          fetchedAt: new Date().toISOString(),
          value: result.value,
          totalCount: result.totalCount,
        });
        setRefreshTick((n) => n + 1);
      })
      .catch((err) => {
        console.warn(
          `[useProjectInvoices] fetch failed for ${projectNo}:`,
          err
        );
      })
      .finally(() => {
        if (!cancelled) setIsFetching(false);
      });
    return () => {
      cancelled = true;
    };
  }, [projectNo]);

  return React.useMemo(() => {
    const cached = readCache<Record<string, unknown>>(ENTITY_SET);
    const all = cached?.value ?? [];
    if (!projectNo) {
      return { invoices: [], isFetching, fetchedAt: cached?.fetchedAt ?? null };
    }
    const projectRows = all.filter(
      (r) => r["mserp_extdmoprojid"] === projectNo
    );
    const financingSet = getFinancingSalesIdSet();
    const filtered =
      financingSet.size > 0
        ? projectRows.filter(
            (r) => !financingSet.has(String(r["mserp_salesid"] ?? ""))
          )
        : projectRows;
    return {
      invoices: filtered,
      isFetching,
      fetchedAt: cached?.fetchedAt ?? null,
    };
  }, [projectNo, isFetching, refreshTick]);
}
