import * as React from "react";
import { getDataverseClient } from "@/freight/lib/dataverse";
import {
  CACHE_UPDATED_EVENT,
  cacheFingerprint,
  readCache,
  writeCache,
  type CacheUpdatedDetail,
} from "@/freight/lib/storage/entityCache";
import { fetchRealizedByMonth } from "@/freight/lib/dataverse/v2/realizedByMonthV2";
import {
  indexRealizedByMonth,
  REALIZED_BY_MONTH_CACHE,
  REALIZED_BY_MONTH_SCOPE_CACHE,
  type RealizedByMonthRow,
  type RealizedByMonthMap,
} from "@/freight/lib/dataverse/realizedByMonth";

export interface UseRealizedByMonthReturn {
  rows: RealizedByMonthRow[];
  byProjectMonth: RealizedByMonthMap;
  computedProjids: string[];
  fetchedAt: string | null;
  isEmpty: boolean;
  isFetching: boolean;
  error: string | null;
  refresh: (projids: string[]) => void;
}

export function useRealizedByMonth(): UseRealizedByMonthReturn {
  const fingerprint = useCacheFingerprint(REALIZED_BY_MONTH_CACHE);
  const [isFetching, setIsFetching] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const snapshot = React.useMemo(() => {
    const cached = readCache<RealizedByMonthRow>(REALIZED_BY_MONTH_CACHE);
    const scope = readCache<string>(REALIZED_BY_MONTH_SCOPE_CACHE);
    const rows = cached?.value ?? [];
    return {
      rows,
      byProjectMonth: indexRealizedByMonth(rows),
      computedProjids: rows.length > 0 ? scope?.value ?? [] : [],
      fetchedAt: cached?.fetchedAt ?? null,
    };
  }, [fingerprint]);

  const runFetch = React.useCallback(async (projids: string[]) => {
    const scoped = [...new Set(projids.filter(Boolean))];
    if (scoped.length === 0) return;
    setIsFetching(true);
    setError(null);
    console.info("[useRealizedByMonth] fetch start —", scoped.length, "projid");
    try {
      const client = getDataverseClient();
      const { rows, computedProjids } = await fetchRealizedByMonth(
        client,
        scoped
      );
      const fetchedAt = new Date().toISOString();
      writeCache(REALIZED_BY_MONTH_CACHE, { fetchedAt, value: rows });
      writeCache(REALIZED_BY_MONTH_SCOPE_CACHE, {
        fetchedAt,
        value: computedProjids,
      });
      console.info(
        "[useRealizedByMonth] fetch OK —",
        rows.length,
        "rows,",
        computedProjids.length,
        "projid"
      );
    } catch (err) {
      console.warn("[useRealizedByMonth] fetch failed:", err);
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setIsFetching(false);
    }
  }, []);

  return {
    rows: snapshot.rows,
    byProjectMonth: snapshot.byProjectMonth,
    computedProjids: snapshot.computedProjids,
    fetchedAt: snapshot.fetchedAt,
    isEmpty: snapshot.rows.length === 0,
    isFetching,
    error,
    refresh: (projids: string[]) => {
      void runFetch(projids);
    },
  };
}

function useCacheFingerprint(entitySet: string): string {
  const [fp, setFp] = React.useState(() => cacheFingerprint(entitySet));
  React.useEffect(() => {
    const storageHandler = (e: StorageEvent) => {
      if (!e.key || e.key === `tyro:dv:${entitySet}`) {
        setFp(cacheFingerprint(entitySet));
      }
    };
    const cacheHandler = (e: Event) => {
      const detail = (e as CustomEvent<CacheUpdatedDetail>).detail;
      if (!detail || detail.entitySet === entitySet) {
        setFp(cacheFingerprint(entitySet));
      }
    };
    window.addEventListener("storage", storageHandler);
    window.addEventListener(CACHE_UPDATED_EVENT, cacheHandler);
    const fresh = cacheFingerprint(entitySet);
    if (fresh !== fp) setFp(fresh);
    return () => {
      window.removeEventListener("storage", storageHandler);
      window.removeEventListener(CACHE_UPDATED_EVENT, cacheHandler);
    };
  }, [entitySet]);
  return fp;
}
