
import { idbClear, idbDelete, idbGetAll, idbPut } from "./idbCache";

export const KEY_PREFIX = "tyrotrade:dv:";

export const CACHE_UPDATED_EVENT = "tyrotrade:cache-updated";

export interface CacheUpdatedDetail {
  entitySet: string;
}

function dispatchCacheUpdated(entitySet: string): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<CacheUpdatedDetail>(CACHE_UPDATED_EVENT, {
      detail: { entitySet },
    })
  );
}

export interface EntityCacheEntry<T = Record<string, unknown>> {
  fetchedAt: string;
  value: T[];
  totalCount?: number;
}

const mirror = new Map<string, EntityCacheEntry>();

export function readCache<T = Record<string, unknown>>(
  entitySet: string
): EntityCacheEntry<T> | null {
  const entry = mirror.get(entitySet);
  return entry ? (entry as EntityCacheEntry<T>) : null;
}

export function patchCachedRow(
  entitySet: string,
  idField: string,
  id: string,
  patch: Record<string, unknown>
): boolean {
  const current = readCache(entitySet);
  if (!current || !Array.isArray(current.value)) return false;

  let hit = false;
  const value = current.value.map((row) => {
    if (String((row as Record<string, unknown>)[idField]) !== id) return row;
    hit = true;
    const next: Record<string, unknown> = { ...(row as Record<string, unknown>), ...patch };
    for (const key of Object.keys(patch)) {
      delete next[`${key}@OData.Community.Display.V1.FormattedValue`];
    }
    return next;
  });
  if (!hit) return false;

  writeCache(entitySet, {
    fetchedAt: new Date().toISOString(),
    value,
    totalCount: current.totalCount,
  });
  return true;
}

export function replaceCachedRowsFor<T extends Record<string, unknown>>(
  entitySet: string,
  keyField: string,
  keyValue: string,
  freshRows: T[],
  opts?: {
    idField?: string;
    merge?: (fresh: T, previous: T | undefined) => T;
  }
): { added: number; removed: number } {
  const current = readCache<T>(entitySet);
  if (!current || !Array.isArray(current.value)) return { added: 0, removed: 0 };

  const kept: T[] = [];
  const previous: T[] = [];
  for (const row of current.value) {
    if (String(row[keyField]) === keyValue) previous.push(row);
    else kept.push(row);
  }

  const idField = opts?.idField;
  const prevById = new Map<string, T>();
  if (idField) for (const r of previous) prevById.set(String(r[idField]), r);

  const merged = opts?.merge
    ? freshRows.map((f) =>
        opts.merge!(f, idField ? prevById.get(String(f[idField])) : undefined)
      )
    : freshRows;

  writeCache<T>(entitySet, {
    fetchedAt: new Date().toISOString(),
    value: [...kept, ...merged],
    totalCount: current.totalCount,
  });
  return { added: merged.length, removed: previous.length };
}

let writeSeq = 0;
const versions = new Map<string, number>();

export function writeCache<T = Record<string, unknown>>(
  entitySet: string,
  entry: EntityCacheEntry<T>
): { ok: boolean; reason?: string } {
  try {
    mirror.set(entitySet, entry as EntityCacheEntry);
    versions.set(entitySet, ++writeSeq);
    dispatchCacheUpdated(entitySet);
    void idbPut(entitySet, entry).catch((err) => {
      console.warn(
        `[entityCache] IndexedDB persist failed for ${entitySet}: ${
          err instanceof Error ? err.name : "unknown"
        }. Data is in-session only.`
      );
    });
    return { ok: true };
  } catch (err) {
    return { ok: false, reason: err instanceof Error ? err.name : "unknown" };
  }
}

export function clearCache(entitySet: string): void {
  mirror.delete(entitySet);
  versions.delete(entitySet);
  dispatchCacheUpdated(entitySet);
  void idbDelete(entitySet).catch(() => {});
}

export function clearAllCaches(): void {
  const keys = [...mirror.keys()];
  mirror.clear();
  versions.clear();
  void idbClear().then(persistOwner).catch(() => {});
  for (const k of keys) dispatchCacheUpdated(k);
}

export function cacheFingerprint(entitySet: string): string {
  const entry = mirror.get(entitySet);
  if (!entry) return "";
  return `${entry.fetchedAt}:${entry.value?.length ?? 0}:${versions.get(entitySet) ?? 0}`;
}

export function listCacheSnapshots(): Array<{
  entitySet: string;
  fetchedAt: string;
  count: number;
}> {
  const out: Array<{ entitySet: string; fetchedAt: string; count: number }> =
    [];
  for (const [entitySet, entry] of mirror) {
    out.push({
      entitySet,
      fetchedAt: entry.fetchedAt,
      count: entry.value?.length ?? 0,
    });
  }
  return out.sort((a, b) => b.fetchedAt.localeCompare(a.fetchedAt));
}

export const OWNER_KEY = "__owner__";
let currentOwner: string | null = null;

function persistOwner(): void {
  if (currentOwner) void idbPut(OWNER_KEY, currentOwner).catch(() => {});
}

export async function hydrateEntityCache(owner: string | null): Promise<void> {
  currentOwner = owner || null;

  try {
    if (typeof localStorage !== "undefined") {
      const lsKeys: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith(KEY_PREFIX)) lsKeys.push(k);
      }
      for (const k of lsKeys) localStorage.removeItem(k);
    }
  } catch {
  }

  if (!currentOwner) return;

  try {
    const all = await idbGetAll();
    const stored = all[OWNER_KEY];
    if (stored !== currentOwner) {
      await idbClear();
      persistOwner();
      return;
    }
    for (const [es, value] of Object.entries(all)) {
      if (es === OWNER_KEY) continue;
      if (value && typeof value === "object") {
        mirror.set(es, value as EntityCacheEntry);
        versions.set(es, ++writeSeq);
      }
    }
  } catch (err) {
    console.warn(
      `[entityCache] IndexedDB hydrate failed: ${
        err instanceof Error ? err.message : String(err)
      }. Running with an empty cache.`
    );
  }

  for (const es of mirror.keys()) dispatchCacheUpdated(es);
}
