import * as React from "react";
import { fetchFixedCosts, type CategoryScope } from "@/freight/lib/dataverse/v2/fixedCostLines";
import { readFixedCosts, writeFixedCosts } from "@/freight/lib/storage/fixedCostsStore";
import {
  type FixedCostsResult,
  type FetchProgress,
  type DateBasis,
} from "@/freight/lib/dataverse/fixedCosts";

const cache = new Map<string, FixedCostsResult>();
const CACHE_LIMIT = 8;
const ROW_BUDGET = 120_000;

function rowCount(): number {
  let total = 0;
  for (const entry of cache.values()) total += entry.rows.length;
  return total;
}

function evictOldest(): boolean {
  const oldest = cache.keys().next();
  if (oldest.done) return false;
  cache.delete(oldest.value);
  return true;
}

function remember(key: string, result: FixedCostsResult): void {
  cache.delete(key);
  cache.set(key, result);
  while (cache.size > CACHE_LIMIT) {
    if (!evictOldest()) break;
  }
  while (cache.size > 1 && rowCount() > ROW_BUDGET) {
    if (!evictOldest()) break;
  }
}

const STALE_MS = 60 * 60 * 1000;
const isStale = (r: FixedCostsResult) => Date.now() - r.fetchedAt >= STALE_MS;

const IDLE_PROGRESS: FetchProgress = {
  ratio: 0,
  rows: 0,
  phase: "scan",
  slicesDone: 0,
  sliceCount: 0,
  scannedVouchers: 0,
};

export interface UseFixedCostsState {
  rows: FixedCostsResult["rows"];
  scannedVouchers: number;
  fetchedAt: number | null;
  isLoading: boolean;
  isRefetching: boolean;
  progress: number;
  progressInfo: FetchProgress;
  error: string | null;
  refresh: () => void;
}

interface State {
  key: string;
  result: FixedCostsResult | null;
  fetching: boolean;
  progressInfo: FetchProgress;
  error: string | null;
}

export function useFixedCosts(
  from: string,
  to: string,
  options?: { enabled?: boolean; dateBasis?: DateBasis; categories?: CategoryScope },
): UseFixedCostsState {
  const enabled = options?.enabled ?? true;
  const dateBasis = options?.dateBasis ?? "invoice";
  const categories = options?.categories ?? "default";
  const key = `${from}..${to}..${dateBasis}..${categories}`;
  const [state, setState] = React.useState<State>(() => {
    const cached = cache.get(key);
    return {
      key,
      result: cached ?? null,
      fetching: enabled && !cached,
      progressInfo: cached ? { ...IDLE_PROGRESS, ratio: 1 } : IDLE_PROGRESS,
      error: null,
    };
  });
  const [reloadToken, setReloadToken] = React.useState(0);
  const skipCacheRef = React.useRef(false);

  React.useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    const skipCache = skipCacheRef.current;
    skipCacheRef.current = false;
    const memory = skipCache ? undefined : cache.get(key);
    const show = (result: FixedCostsResult) =>
      setState({ key, result, fetching: false, progressInfo: { ...IDLE_PROGRESS, ratio: 1 }, error: null });
    if (memory && !isStale(memory)) {
      show(memory);
      return;
    }
    setState((s) => ({
      key,
      result: memory ?? (s.key === key ? s.result : null),
      fetching: true,
      progressInfo: IDLE_PROGRESS,
      error: null,
    }));
    const saved = skipCache || memory ? Promise.resolve(null) : readFixedCosts(key);
    void saved.then((persisted) => {
      if (cancelled) return;
      if (persisted) {
        remember(key, persisted);
        if (!isStale(persisted)) {
          show(persisted);
          return;
        }
        setState((s) => ({ ...s, key, result: persisted, fetching: true }));
      }
      load();
    });
    const load = () =>
      fetchFixedCosts(
      from,
      to,
      (p: FetchProgress) => {
        if (!cancelled) {
          setState((s) => (s.key === key ? { ...s, progressInfo: p } : s));
        }
      },
      dateBasis,
      { categories },
    )
      .then((result) => {
        remember(key, result);
        void writeFixedCosts(key, result);
        if (!cancelled) {
          setState((s) => ({
            key,
            result,
            fetching: false,
            progressInfo: { ...s.progressInfo, ratio: 1 },
            error: null,
          }));
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setState((s) => ({
          key,
          result: s.key === key ? s.result : null,
          fetching: false,
          progressInfo: { ...s.progressInfo, ratio: 1 },
          error: err instanceof Error ? err.message : String(err),
        }));
      });
    return () => {
      cancelled = true;
    };
  }, [key, from, to, dateBasis, categories, reloadToken, enabled]);

  const refresh = React.useCallback(() => {
    cache.delete(key);
    skipCacheRef.current = true;
    setReloadToken((n) => n + 1);
  }, [key]);

  const shownAt = state.key === key && !state.fetching ? state.result?.fetchedAt : undefined;
  React.useEffect(() => {
    if (!enabled || shownAt === undefined) return;
    const t = window.setTimeout(() => {
      skipCacheRef.current = true;
      setReloadToken((n) => n + 1);
    }, Math.max(0, shownAt + STALE_MS - Date.now()));
    return () => window.clearTimeout(t);
  }, [enabled, shownAt]);

  return {
    rows: state.result?.rows ?? [],
    scannedVouchers: state.result?.scannedVouchers ?? 0,
    fetchedAt: state.result?.fetchedAt ?? null,
    isLoading: state.fetching && state.result === null,
    isRefetching: state.fetching && state.result !== null,
    progress: state.progressInfo.ratio,
    progressInfo: state.progressInfo,
    error: state.error,
    refresh,
  };
}
