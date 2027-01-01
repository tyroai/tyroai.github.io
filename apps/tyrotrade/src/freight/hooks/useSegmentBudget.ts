import * as React from "react";
import { getDataverseClient } from "@/freight/lib/dataverse";
import { readCache, writeCache } from "@/freight/lib/storage/entityCache";
import { BUDGET_COLUMNS } from "@/freight/lib/dataverse/columnOrder";

const ENTITY_SET = "mserp_tryaiprojectbudgetlineentities";

export interface UseSegmentBudgetReturn {
  rows: Record<string, unknown>[];
  isFetching: boolean;
  fetchedAt: string | null;
  error: string | null;
}

export function useSegmentBudget(
  segment: string | null | undefined
): UseSegmentBudgetReturn {
  const [isFetching, setIsFetching] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [refreshTick, setRefreshTick] = React.useState(0);

  React.useEffect(() => {
    if (!segment) return;
    let cancelled = false;
    setIsFetching(true);
    setError(null);
    (async () => {
      try {
        const client = getDataverseClient();
        const escaped = segment.replace(/'/g, "''");
        const result = await client.listAll<Record<string, unknown>>(
          ENTITY_SET,
          {
            $filter: `mserp_segment eq '${escaped}'`,
            $select: BUDGET_COLUMNS.join(","),
            $count: true,
          }
        );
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
          `[useSegmentBudget] fetch failed for segment "${segment}":`,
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
  }, [segment]);

  return React.useMemo(() => {
    const cached = readCache<Record<string, unknown>>(ENTITY_SET);
    const all = cached?.value ?? [];
    if (!segment) {
      return {
        rows: [],
        isFetching,
        fetchedAt: cached?.fetchedAt ?? null,
        error,
      };
    }
    const segmentRows = all.filter((r) => r["mserp_segment"] === segment);
    return {
      rows: segmentRows,
      isFetching,
      fetchedAt: cached?.fetchedAt ?? null,
      error,
    };
  }, [segment, isFetching, error, refreshTick]);
}
