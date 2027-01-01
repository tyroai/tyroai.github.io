import * as React from "react";
import {
  KEY_PREFIX,
  CACHE_UPDATED_EVENT,
  cacheFingerprint,
  readCache,
  type CacheUpdatedDetail,
} from "@/freight/lib/storage/entityCache";
import {
  composeProjects,
  type ComposeWarnings,
} from "@/freight/lib/dataverse/composeProjects";
import type { Project } from "@/freight/lib/dataverse/entities";
import { ShipRowsOverrideContext } from "@/freight/data/vesselSource";

export const PROJECT_CACHE_SETS = {
  projects: "mserp_etgtryprojecttableentities",
  subProject: "mserp_trysubprojectentities",
  ship: "mserp_tryaiprojectshiprelationentities",
  lines: "mserp_tryaiprojectlineentities",
  estimatedExpenseAggregate: "estimatedExpenseAggregateByProject",
  salesAggregate: "salesAggregateByProject",
  purchaseAggregate: "purchaseAggregateByProject",
} as const;

export interface UseRealProjectsReturn {
  projects: Project[];
  isEmpty: boolean;
  fetchedAt: {
    projects: string | null;
    ship: string | null;
    lines: string | null;
    estimatedExpense: string | null;
  };
  warnings: ComposeWarnings | null;
}

let lastWarningFingerprint = "";

export function useRealProjects(): UseRealProjectsReturn {
  const fpProjects = useCacheFingerprint(PROJECT_CACHE_SETS.projects);
  const fpSubProject = useCacheFingerprint(PROJECT_CACHE_SETS.subProject);
  const fpShip = useCacheFingerprint(PROJECT_CACHE_SETS.ship);
  const fpLines = useCacheFingerprint(PROJECT_CACHE_SETS.lines);
  const fpExpenseAgg = useCacheFingerprint(
    PROJECT_CACHE_SETS.estimatedExpenseAggregate
  );
  const fpSalesAgg = useCacheFingerprint(PROJECT_CACHE_SETS.salesAggregate);
  const fpPurchaseAgg = useCacheFingerprint(PROJECT_CACHE_SETS.purchaseAggregate);
  const shipOverride = React.useContext(ShipRowsOverrideContext);

  return React.useMemo<UseRealProjectsReturn>(() => {
    const projC = readCache<Record<string, unknown>>(PROJECT_CACHE_SETS.projects);
    const subProjC = readCache<Record<string, unknown>>(
      PROJECT_CACHE_SETS.subProject
    );
    const shipC = readCache<Record<string, unknown>>(PROJECT_CACHE_SETS.ship);
    const linesC = readCache<Record<string, unknown>>(PROJECT_CACHE_SETS.lines);
    const expAggC = readCache<Record<string, unknown>>(
      PROJECT_CACHE_SETS.estimatedExpenseAggregate
    );
    const salesAggC = readCache<Record<string, unknown>>(
      PROJECT_CACHE_SETS.salesAggregate
    );
    const purchaseAggC = readCache<Record<string, unknown>>(
      PROJECT_CACHE_SETS.purchaseAggregate
    );

    const fetchedAt = {
      projects: projC?.fetchedAt ?? null,
      ship: shipC?.fetchedAt ?? null,
      lines: linesC?.fetchedAt ?? null,
      estimatedExpense: expAggC?.fetchedAt ?? null,
    };

    if (!projC || projC.value.length === 0) {
      return { projects: [], isEmpty: true, fetchedAt, warnings: null };
    }

    const composed = composeProjects({
      projectRows: projC.value,
      shipRows: shipOverride ?? shipC?.value ?? [],
      lineRows: linesC?.value ?? [],
      expenseAggregateRows: expAggC?.value ?? [],
      salesAggregateRows: salesAggC?.value ?? [],
      purchaseAggregateRows: purchaseAggC?.value ?? [],
      subProjectRows: subProjC?.value ?? [],
    });

    const unresolved = composed.warnings.unresolvedPorts;
    if (unresolved.length > 0) {
      const fp = unresolved.join("|");
      if (fp !== lastWarningFingerprint) {
        lastWarningFingerprint = fp;
        console.warn(
          `[TYRO] ${unresolved.length} port adı portCoordinates.ts'te bulunamadı — eklenmesi gerekiyor:\n  ` +
            unresolved.map((p) => `  • ${p}`).join("\n"),
        );
      }
    }

    return {
      projects: composed.projects,
      isEmpty: false,
      fetchedAt,
      warnings: composed.warnings,
    };
  }, [
    fpProjects,
    fpSubProject,
    fpShip,
    fpLines,
    fpExpenseAgg,
    fpSalesAgg,
    fpPurchaseAgg,
    shipOverride,
  ]);
}

function useCacheFingerprint(entitySet: string): string {
  const [fp, setFp] = React.useState(() => readFingerprint(entitySet));
  React.useEffect(() => {
    const storageHandler = (e: StorageEvent) => {
      if (!e.key || e.key === `${KEY_PREFIX}${entitySet}`) {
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
