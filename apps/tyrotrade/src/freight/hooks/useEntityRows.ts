import * as React from "react";
import {
  getDataverseClient,
  type DataverseListResponse,
  type ODataQuery,
} from "@/freight/lib/dataverse";
import {
  CACHE_UPDATED_EVENT,
  readCache,
  writeCache,
  type CacheUpdatedDetail,
  type EntityCacheEntry,
} from "@/freight/lib/storage/entityCache";

interface UseEntityRowsArgs {
  entitySet: string;
  query?: ODataQuery;
}

interface EntityRowsState<T> {
  rows: T[];
  totalCount?: number;
  fetchedAt: string | null;
  loaded: number | null;
  isFetching: boolean;
  isError: boolean;
  error: Error | null;
}

export interface UseEntityRowsReturn<T> extends EntityRowsState<T> {
  refetch: (queryOverride?: ODataQuery) => Promise<void>;
}

export function useEntityRows<T = Record<string, unknown>>({
  entitySet,
  query,
}: UseEntityRowsArgs): UseEntityRowsReturn<T> {
  const [state, setState] = React.useState<EntityRowsState<T>>(() => {
    const cached = readCache<T>(entitySet);
    return {
      rows: cached?.value ?? [],
      totalCount: cached?.totalCount,
      fetchedAt: cached?.fetchedAt ?? null,
      loaded: null,
      isFetching: false,
      isError: false,
      error: null,
    };
  });

  const lastEntityRef = React.useRef(entitySet);
  React.useEffect(() => {
    if (lastEntityRef.current !== entitySet) {
      lastEntityRef.current = entitySet;
      const cached = readCache<T>(entitySet);
      setState({
        rows: cached?.value ?? [],
        totalCount: cached?.totalCount,
        fetchedAt: cached?.fetchedAt ?? null,
        loaded: null,
        isFetching: false,
        isError: false,
        error: null,
      });
    }
  }, [entitySet]);

  React.useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<CacheUpdatedDetail>).detail;
      if (!detail || detail.entitySet !== entitySet) return;
      const cached = readCache<T>(entitySet);
      if (!cached) return;
      setState((s) => {
        if (s.isFetching) return s;
        return {
          ...s,
          rows: cached.value,
          totalCount: cached.totalCount,
          fetchedAt: cached.fetchedAt,
          loaded: cached.value.length,
          isError: false,
          error: null,
        };
      });
    };
    window.addEventListener(CACHE_UPDATED_EVENT, handler);
    return () => window.removeEventListener(CACHE_UPDATED_EVENT, handler);
  }, [entitySet]);

  const refetch = React.useCallback(async (queryOverride?: ODataQuery) => {
    setState((s) => ({
      ...s,
      isFetching: true,
      isError: false,
      error: null,
      loaded: 0,
    }));

    try {
      const client = getDataverseClient();
      const effectiveQuery = queryOverride ?? query;
      const result: DataverseListResponse<T> = await client.listAll<T>(
        entitySet,
        effectiveQuery,
        (loaded) => {
          setState((s) => ({ ...s, loaded }));
        }
      );

      const fetchedAt = new Date().toISOString();
      const entry: EntityCacheEntry<T> = {
        fetchedAt,
        value: result.value,
        totalCount: result.totalCount,
      };
      writeCache(entitySet, entry);

      setState({
        rows: result.value,
        totalCount: result.totalCount,
        fetchedAt,
        loaded: result.value.length,
        isFetching: false,
        isError: false,
        error: null,
      });
    } catch (err) {
      setState((s) => ({
        ...s,
        isFetching: false,
        isError: true,
        error: err instanceof Error ? err : new Error(String(err)),
      }));
    }
  }, [entitySet, JSON.stringify(query ?? {})]);

  return { ...state, refetch };
}
