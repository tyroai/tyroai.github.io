import * as React from "react";
import { getDataverseClient } from "@/freight/lib/dataverse";
import { readCache, writeCache } from "@/freight/lib/storage/entityCache";
import { EXPENSE_COLUMNS } from "@/freight/lib/dataverse/columnOrder";
import { projectEstimateSplit } from "@/freight/lib/dataverse/v2/estimate";

const ENTITY_SET = "mserp_dmoaiotherexpenseentities";

export interface UseProjectEstimatedExpenseReturn {
  rows: Record<string, unknown>[];
  isFetching: boolean;
  fetchedAt: string | null;
  error: string | null;
}

async function legacyEstimateSplit(projectNo: string) {
  const client = getDataverseClient();
  const query = (fk: string) =>
    client.listAll<Record<string, unknown>>(ENTITY_SET, {
      $filter: `${fk} eq '${projectNo}'`,
      $select: EXPENSE_COLUMNS.join(","),
    });
  const [planRes, headerRes] = await Promise.all([query("mserp_dmoplanprojectid"), query("mserp_extdmoprojid")]);
  return { plan: planRes.value, header: headerRes.value };
}

export function useProjectEstimatedExpense(
  projectNo: string | null | undefined
): UseProjectEstimatedExpenseReturn {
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
        const { plan, header } = await projectEstimateSplit(projectNo, legacyEstimateSplit);
        if (cancelled) return;
        const unitSum = (rows: Record<string, unknown>[]) =>
          rows.reduce((s, r) => s + (Number(r.mserp_expamountusdd) || 0), 0);
        const chosen =
          unitSum(header) > unitSum(plan) ? header : plan;
        writeCache(ENTITY_SET, {
          fetchedAt: new Date().toISOString(),
          value: chosen,
          totalCount: chosen.length,
        });
        setRefreshTick((n) => n + 1);
      } catch (err) {
        if (cancelled) return;
        console.warn(
          `[useProjectEstimatedExpense] fetch failed for ${projectNo}:`,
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
      (r) =>
        r["mserp_dmoplanprojectid"] === projectNo ||
        r["mserp_extdmoprojid"] === projectNo
    );
    return {
      rows: projectRows,
      isFetching,
      fetchedAt: cached?.fetchedAt ?? null,
      error,
    };
  }, [projectNo, isFetching, error, refreshTick]);
}
