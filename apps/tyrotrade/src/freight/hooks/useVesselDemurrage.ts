import * as React from "react";
import { getDataverseClient } from "@/freight/lib/dataverse";
import {
  CACHE_UPDATED_EVENT,
  cacheFingerprint,
  readCache,
  writeCache,
  type CacheUpdatedDetail,
} from "@/freight/lib/storage/entityCache";
import {
  fetchVesselDemurrage,
  type DemurrageProjectRow,
  type DemurrageWindow,
} from "@/freight/lib/dataverse/demurrage";
import {
  buildProjectNameLookup,
  buildVesselLabelLookup,
} from "@/freight/lib/vesselLabel";
import { parseDemurrageNote } from "@/freight/lib/demurrageNotes";
import { MIRROR_FRESH_MS } from "@/freight/lib/mirrorRefresh";
import { ExposureOverrideContext, fabricDemurrageRows } from "@/freight/data/exposureSource";
import {
  NOTE_SIDES,
  dropBilledNotes,
  firstLocalDate,
  inWindow,
  type NoteItem,
} from "@/freight/lib/shipNoteMatching";

const DEMURRAGE_CACHE = "vesselDemurrage_v9";

const AUTO_FETCH_DELAY_MS = 400;

function windowKey(w: DemurrageWindow | null): string {
  return w ? `${DEMURRAGE_CACHE}_${w.from}_${w.to}` : `${DEMURRAGE_CACHE}_all`;
}

export const SHIP_ENTITY_SET = "mserp_tryaiprojectshiprelationentities";
export const PROJECT_ENTITY_SET = "mserp_etgtryprojecttableentities";
export const SUBPROJECT_ENTITY_SET = "mserp_trysubprojectentities";

export const DEMURRAGE_TRADER = "TRD-OGM";

export const STALE_AFTER_MS = MIRROR_FRESH_MS;

export interface VesselDemurrageRow {
  projectNo: string;
  label: string;
  totalUsd: number;
  lineCount: number;
  latestDate: string | null;
  estimatedUsd?: number;
}

export interface VesselDemurrage {
  rows: VesselDemurrageRow[];
  totalUsd: number;
  count: number;
  fetchedAt: string | null;
  isFetching: boolean;
  error: string | null;
  refresh: () => void;
}

export function useVesselDemurrage(
  period?: DemurrageWindow | null
): VesselDemurrage {
  const from = period?.from ?? null;
  const to = period?.to ?? null;
  const windowRef = React.useMemo<DemurrageWindow | null>(
    () => (from && to ? { from, to } : null),
    [from, to]
  );
  const cacheKey = React.useMemo(() => windowKey(windowRef), [windowRef]);
  const fpDemurrage = useCacheFingerprint(cacheKey);
  const fpShip = useCacheFingerprint(SHIP_ENTITY_SET);
  const fpProjects = useCacheFingerprint(PROJECT_ENTITY_SET);
  const fpSubProjects = useCacheFingerprint(SUBPROJECT_ENTITY_SET);

  const traderByProjectId = React.useMemo(
    () =>
      buildTraderLookup(
        readCache<Record<string, unknown>>(PROJECT_ENTITY_SET)?.value ?? [],
        readCache<Record<string, unknown>>(SUBPROJECT_ENTITY_SET)?.value ?? []
      ),
    [fpProjects, fpSubProjects]
  );

  const [isFetching, setIsFetching] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const override = React.useContext(ExposureOverrideContext);

  const snapshot = React.useMemo(() => {
    if (override) {
      return { rows: fabricDemurrageRows(override.demurrage, from, to), fetchedAt: override.fetchedAt };
    }
    const cached = readCache<DemurrageProjectRow>(cacheKey);
    return {
      rows: cached?.value ?? [],
      fetchedAt: cached?.fetchedAt ?? null,
    };
  }, [fpDemurrage, cacheKey, override, from, to]);

  const runFetch = React.useCallback(async (w: DemurrageWindow | null) => {
    setIsFetching(true);
    setError(null);
    try {
      const rows = await fetchVesselDemurrage(getDataverseClient(), w);
      writeCache(windowKey(w), {
        fetchedAt: new Date().toISOString(),
        value: rows,
      });
    } catch (err) {
      console.warn("[useVesselDemurrage] fetch failed:", err);
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setIsFetching(false);
    }
  }, []);

  const autoRanRef = React.useRef<Set<string>>(new Set());
  React.useEffect(() => {
    if (override) return;
    if (autoRanRef.current.has(cacheKey)) return;
    const { fetchedAt } = snapshot;
    const fresh =
      fetchedAt != null &&
      Date.now() - new Date(fetchedAt).getTime() < STALE_AFTER_MS;
    if (fresh) return;
    const id = window.setTimeout(() => {
      autoRanRef.current.add(cacheKey);
      void runFetch(windowRef);
    }, AUTO_FETCH_DELAY_MS);
    return () => window.clearTimeout(id);
  }, [snapshot, runFetch, windowRef, cacheKey, override]);

  const model = React.useMemo(
    () =>
      composeDemurrage({
        invoiceRows: snapshot.fetchedAt != null ? snapshot.rows : null,
        shipRows:
          override?.shipRows ??
          readCache<Record<string, unknown>>(SHIP_ENTITY_SET)?.value ??
          [],
        projectRows:
          readCache<Record<string, unknown>>(PROJECT_ENTITY_SET)?.value ?? [],
        subProjectRows:
          readCache<Record<string, unknown>>(SUBPROJECT_ENTITY_SET)?.value ??
          [],
        traders: traderByProjectId,
        from,
        to,
      }),
    [snapshot, fpShip, fpProjects, fpSubProjects, traderByProjectId, from, to, override]
  );

  const refresh = React.useCallback(
    () => (override ? override.reload() : void runFetch(windowRef)),
    [runFetch, windowRef, override]
  );
  return {
    ...model,
    fetchedAt: snapshot.fetchedAt,
    isFetching: override ? false : isFetching,
    error: override ? null : error,
    refresh,
  };
}

export const NOTES_FROM = "2026-07-01";

export function composeDemurrage(input: {
  invoiceRows: DemurrageProjectRow[] | null;
  shipRows: Record<string, unknown>[];
  projectRows: Record<string, unknown>[];
  subProjectRows: Record<string, unknown>[];
  traders?: Map<string, { traderNo: string; mainTraderNo: string }>;
  from: string | null;
  to: string | null;
}): { rows: VesselDemurrageRow[]; totalUsd: number; count: number } {
  const { invoiceRows, shipRows, from, to } = input;
  const traders =
    input.traders ?? buildTraderLookup(input.projectRows, input.subProjectRows);
  const inScope = (projectNo: string) => {
    const trader = traders.get(projectNo);
    return (
      trader?.traderNo === DEMURRAGE_TRADER ||
      trader?.mainTraderNo === DEMURRAGE_TRADER
    );
  };
  const labels = buildLabelLookup(
    shipRows,
    input.projectRows,
    input.subProjectRows
  );

  const billedByProject = new Map<string, DemurrageProjectRow>();
  for (const r of invoiceRows ?? []) {
    if (inScope(r.projectNo)) billedByProject.set(r.projectNo, r);
  }

  const notesByProject = new Map<string, NoteItem[]>();
  const skipped: string[] = [];
  if (invoiceRows) {
    for (const s of shipRows) {
      const projectNo = readStr(s, "mserp_tryshipprojid").trim();
      if (!projectNo || !inScope(projectNo)) continue;
      for (const side of NOTE_SIDES) {
        const parsed = parseDemurrageNote(readStr(s, side.field));
        skipped.push(...parsed.skipped.map((m) => `${projectNo}: ${m}`));
        if (parsed.amounts.length === 0) continue;
        const date = firstLocalDate(s, side.dates);
        if (date != null && date < NOTES_FROM) continue;
        const list = notesByProject.get(projectNo) ?? [];
        for (const a of parsed.amounts) {
          list.push({ usd: a.usd, date, billed: false });
        }
        notesByProject.set(projectNo, list);
      }
    }
  }
  if (skipped.length > 0) {
    console.warn("[demurrage] USD dışı not tutarı sayılmadı:", skipped);
  }

  const rows: VesselDemurrageRow[] = [];
  const matched: string[] = [];
  for (const projectNo of new Set([
    ...billedByProject.keys(),
    ...notesByProject.keys(),
  ])) {
    const billed = billedByProject.get(projectNo);
    const notes = dropBilledNotes(
      notesByProject.get(projectNo) ?? [],
      billed?.invoices ?? [],
      (usd) => matched.push(`${projectNo}: ${usd}`)
    ).filter((n) => inWindow(n.date, from, to));
    const estimatedUsd = notes.reduce((s, n) => s + n.usd, 0);
    const totalUsd = (billed?.totalUsd ?? 0) + estimatedUsd;
    if (!(totalUsd > 0)) continue;
    rows.push({
      projectNo,
      label: labels.get(projectNo) ?? "",
      totalUsd,
      lineCount: billed?.lineCount ?? 0,
      latestDate: billed?.latestDate ?? null,
      estimatedUsd,
    });
  }
  if (matched.length > 0) {
    console.info("[demurrage] faturalanmış not (sayılmadı):", matched);
  }
  rows.sort((a, b) => b.totalUsd - a.totalUsd);
  return {
    rows,
    totalUsd: rows.reduce((sum, r) => sum + r.totalUsd, 0),
    count: rows.length,
  };
}

export function readStr(r: Record<string, unknown>, k: string): string {
  const v = r[k];
  return typeof v === "string" ? v : v == null ? "" : String(v);
}

export function buildLabelLookup(
  shipRows: Record<string, unknown>[],
  projectRows: Record<string, unknown>[],
  subProjectRows: Record<string, unknown>[]
): Map<string, string> {
  return buildVesselLabelLookup(
    shipRows,
    buildProjectNameLookup(projectRows, subProjectRows)
  );
}

export function buildTraderLookup(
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
    const inherited = byParentId.get(readStr(sp, "mserp_projid").trim());
    if (inherited) lookup.set(subProjid, inherited);
  }
  return lookup;
}


export function useCacheFingerprint(entitySet: string): string {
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
