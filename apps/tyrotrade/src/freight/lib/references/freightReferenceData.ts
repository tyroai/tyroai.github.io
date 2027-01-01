import { composeProjects } from "@/freight/lib/dataverse/composeProjects";
import { PROJECT_CACHE_SETS as SETS_MAP } from "@/freight/hooks/useRealProjects";
import {
  cacheFingerprint,
  readCache,
} from "@/freight/lib/storage/entityCache";
import type { Project } from "@/freight/lib/dataverse/entities";


export interface FreightReferenceData {
  projects: Project[];
  isEmpty: boolean;
  fetchedAt: { projects: string | null; ship: string | null };
}

const SETS = [
  SETS_MAP.projects,
  SETS_MAP.subProject,
  SETS_MAP.ship,
  SETS_MAP.lines,
  SETS_MAP.estimatedExpenseAggregate,
  SETS_MAP.salesAggregate,
  SETS_MAP.purchaseAggregate,
];

let memo: { key: string; value: FreightReferenceData } | null = null;

export function freightReferenceData(): FreightReferenceData {
  const key = SETS.map((set) => cacheFingerprint(set)).join("|");
  if (memo && memo.key === key) return memo.value;

  const projC = readCache<Record<string, unknown>>(SETS_MAP.projects);
  const subProjC = readCache<Record<string, unknown>>(SETS_MAP.subProject);
  const shipC = readCache<Record<string, unknown>>(SETS_MAP.ship);
  const linesC = readCache<Record<string, unknown>>(SETS_MAP.lines);
  const expAggC = readCache<Record<string, unknown>>(
    SETS_MAP.estimatedExpenseAggregate
  );
  const salesAggC = readCache<Record<string, unknown>>(
    SETS_MAP.salesAggregate
  );
  const purchaseAggC = readCache<Record<string, unknown>>(
    SETS_MAP.purchaseAggregate
  );

  const fetchedAt = {
    projects: projC?.fetchedAt ?? null,
    ship: shipC?.fetchedAt ?? null,
  };

  const value: FreightReferenceData =
    !projC || projC.value.length === 0
      ? { projects: [], isEmpty: true, fetchedAt }
      : {
          projects: composeProjects({
            projectRows: projC.value,
            shipRows: shipC?.value ?? [],
            lineRows: linesC?.value ?? [],
            expenseAggregateRows: expAggC?.value ?? [],
            salesAggregateRows: salesAggC?.value ?? [],
            purchaseAggregateRows: purchaseAggC?.value ?? [],
            subProjectRows: subProjC?.value ?? [],
          }).projects,
          isEmpty: false,
          fetchedAt,
        };

  memo = { key, value };
  return value;
}
