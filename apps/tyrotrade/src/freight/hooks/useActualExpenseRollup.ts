import * as React from "react";
import { getDataverseClient } from "@/freight/lib/dataverse";
import {
  CACHE_UPDATED_EVENT,
  cacheFingerprint,
  readCache,
  writeCache,
  type CacheUpdatedDetail,
} from "@/freight/lib/storage/entityCache";
import { ACTUAL_EXPENSE_ROLLUP_CACHE } from "@/freight/lib/dataverse/refreshAll";
import { fetchActualExpenseRollup } from "@/freight/lib/dataverse/v2/realizedLines";
import {
  ROLLUP_STAGES,
  type ActualExpenseRollupRow,
  type RollupProgress,
  type RollupStage,
} from "@/freight/lib/dataverse/actualExpenseRollup";

export type StageStatus = "pending" | "running" | "done";

export interface StageProgress {
  stage: RollupStage;
  status: StageStatus;
  count: number | null;
}


export interface UseActualExpenseRollupReturn {
  rows: ActualExpenseRollupRow[];
  computedProjids: string[];
  fetchedAt: string | null;
  isEmpty: boolean;
  isFetching: boolean;
  error: string | null;
  stages: StageProgress[];
  refresh: (projids?: string[]) => void;
}

const ROLLUP_SCOPE_CACHE = "actualExpenseRollupScope";

const INITIAL_STAGES: StageProgress[] = ROLLUP_STAGES.map((stage) => ({
  stage,
  status: "pending",
  count: null,
}));

export function useActualExpenseRollup(): UseActualExpenseRollupReturn {
  const fingerprint = useCacheFingerprint(ACTUAL_EXPENSE_ROLLUP_CACHE);
  const [isFetching, setIsFetching] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [stages, setStages] = React.useState<StageProgress[]>(INITIAL_STAGES);

  const snapshot = React.useMemo(() => {
    const cached = readCache<ActualExpenseRollupRow>(
      ACTUAL_EXPENSE_ROLLUP_CACHE
    );
    const scope = readCache<string>(ROLLUP_SCOPE_CACHE);
    const rows = cached?.value ?? [];
    return {
      rows,
      computedProjids: rows.length > 0 ? (scope?.value ?? []) : [],
      fetchedAt: cached?.fetchedAt ?? null,
    };
  }, [fingerprint]);

  const applyProgress = React.useCallback(
    (p: RollupProgress) => {
      setStages((prev) =>
        prev.map((s) =>
          s.stage === p.stage
            ? {
                stage: p.stage,
                status: p.status,
                count: p.count ?? s.count,
              }
            : s
        )
      );
    },
    []
  );

  const runFetch = React.useCallback(
    async (projidsOverride?: string[]) => {
      setIsFetching(true);
      setError(null);
      setStages(INITIAL_STAGES);
      try {
        const client = getDataverseClient();
        let projids: string[];
        if (projidsOverride && projidsOverride.length > 0) {
          projids = [...new Set(projidsOverride.filter(Boolean))];
        } else {
          const projidCache = readCache<Record<string, unknown>>(
            "mserp_etgtryprojecttableentities"
          );
          const subProjidCache = readCache<Record<string, unknown>>(
            "mserp_trysubprojectentities"
          );
          const idSet = new Set<string>();
          for (const r of projidCache?.value ?? []) {
            const id = r.mserp_projid as string | undefined;
            if (id) idSet.add(id);
          }
          for (const r of subProjidCache?.value ?? []) {
            const id = r.mserp_subprojectid as string | undefined;
            if (id) idSet.add(id);
          }
          projids = [...idSet];
        }

        const rollup = await fetchActualExpenseRollup(
          client,
          projids,
          applyProgress
        );
        const fetchedAt = new Date().toISOString();
        writeCache(ACTUAL_EXPENSE_ROLLUP_CACHE, {
          fetchedAt,
          value: rollup,
        });
        writeCache(ROLLUP_SCOPE_CACHE, { fetchedAt, value: projids });
      } catch (err) {
        console.warn("[useActualExpenseRollup] fetch failed:", err);
        setError(err instanceof Error ? err.message : String(err));
      } finally {
        setIsFetching(false);
      }
    },
    [applyProgress]
  );


  return {
    rows: snapshot.rows,
    computedProjids: snapshot.computedProjids,
    fetchedAt: snapshot.fetchedAt,
    isEmpty: snapshot.rows.length === 0,
    isFetching,
    error,
    stages,
    refresh: (projids?: string[]) => {
      void runFetch(projids);
    },
  };
}


function useCacheFingerprint(entitySet: string): string {
  const [fp, setFp] = React.useState(() => readFingerprint(entitySet));
  React.useEffect(() => {
    const storageHandler = (e: StorageEvent) => {
      if (!e.key || e.key === `tyro:dv:${entitySet}`) {
        setFp(readFingerprint(entitySet));
      }
    };
    const cacheHandler = (e: Event) => {
      const detail = (e as CustomEvent<CacheUpdatedDetail>).detail;
      if (!detail || detail.entitySet === entitySet) {
        setFp(readFingerprint(entitySet));
      }
    };
    window.addEventListener("storage", storageHandler);
    window.addEventListener(CACHE_UPDATED_EVENT, cacheHandler);
    const fresh = readFingerprint(entitySet);
    if (fresh !== fp) setFp(fresh);
    return () => {
      window.removeEventListener("storage", storageHandler);
      window.removeEventListener(CACHE_UPDATED_EVENT, cacheHandler);
    };
  }, [entitySet]);
  return fp;
}

function readFingerprint(entitySet: string): string {
  return cacheFingerprint(entitySet);
}
