import * as React from "react";
import {
  CACHE_UPDATED_EVENT,
  cacheFingerprint,
  readCache,
  type CacheUpdatedDetail,
} from "@/freight/lib/storage/entityCache";
import {
  selectPendingPaymentsFromShips,
  type PendingPayments,
} from "@/freight/lib/selectors/overview";
import { buildProjectNameLookup } from "@/freight/lib/vesselLabel";
import { ExposureOverrideContext } from "@/freight/data/exposureSource";

const SHIP_ENTITY_SET = "mserp_tryaiprojectshiprelationentities";
const PROJECT_ENTITY_SET = "mserp_etgtryprojecttableentities";
const SUBPROJECT_ENTITY_SET = "mserp_trysubprojectentities";

const PENDING_PAYMENTS_TRADER = "TRD-OGM";

export function usePendingPayments(): PendingPayments {
  const fpShip = useCacheFingerprint(SHIP_ENTITY_SET);
  const fpProjects = useCacheFingerprint(PROJECT_ENTITY_SET);
  const fpSubProjects = useCacheFingerprint(SUBPROJECT_ENTITY_SET);
  const override = React.useContext(ExposureOverrideContext);
  return React.useMemo(() => {
    const shipCache = readCache<Record<string, unknown>>(SHIP_ENTITY_SET);
    const projectCache = readCache<Record<string, unknown>>(PROJECT_ENTITY_SET);
    const subProjectCache = readCache<Record<string, unknown>>(
      SUBPROJECT_ENTITY_SET
    );
    const traderByProjectId = buildTraderLookup(
      projectCache?.value ?? [],
      subProjectCache?.value ?? []
    );
    const shipRows = (override?.shipRows ?? shipCache?.value ?? []).filter((s) => {
      const projectNo = readStr(s, "mserp_tryshipprojid").trim();
      const trader = traderByProjectId.get(projectNo);
      return (
        trader?.traderNo === PENDING_PAYMENTS_TRADER ||
        trader?.mainTraderNo === PENDING_PAYMENTS_TRADER
      );
    });
    return selectPendingPaymentsFromShips(
      shipRows,
      new Date(),
      undefined,
      buildProjectNameLookup(
        projectCache?.value ?? [],
        subProjectCache?.value ?? []
      )
    );
  }, [fpShip, fpProjects, fpSubProjects, override]);
}

function readStr(r: Record<string, unknown>, k: string): string {
  const v = r[k];
  return typeof v === "string" ? v : v == null ? "" : String(v);
}

function buildTraderLookup(
  projectRows: Record<string, unknown>[],
  subProjectRows: Record<string, unknown>[]
): Map<string, { traderNo: string; mainTraderNo: string }> {
  const byParentId = new Map<
    string,
    { traderNo: string; mainTraderNo: string }
  >();
  for (const p of projectRows) {
    const projid = readStr(p, "mserp_projid").trim();
    if (!projid) continue;
    byParentId.set(projid, {
      traderNo: readStr(p, "mserp_traderid").trim(),
      mainTraderNo: readStr(p, "mserp_maintraderid").trim(),
    });
  }
  const lookup = new Map(byParentId);
  for (const sp of subProjectRows) {
    const subProjid = readStr(sp, "mserp_subprojectid").trim();
    if (!subProjid) continue;
    const parentProjid = readStr(sp, "mserp_projid").trim();
    const inherited = byParentId.get(parentProjid);
    if (inherited) lookup.set(subProjid, inherited);
  }
  return lookup;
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
