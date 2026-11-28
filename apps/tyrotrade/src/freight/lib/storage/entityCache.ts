/**
 * Entity-row cache — in-memory mirror (synchronous source of truth) backed by
 * IndexedDB (asynchronous persistence).
 *
 * WHY THIS SHAPE: the old implementation wrote straight to localStorage, which
 * caps at ~5 MB (less, and flakier, on iOS Safari). Our entity caches total
 * ~3.5–6 MB, so on mobile the writes silently failed (`QuotaExceededError`)
 * and every consumer — which reads synchronously via a fingerprint — saw an
 * empty cache. Result: "refresh ran but Sefer Takibi / Genel Bakış show
 * nothing" on phones.
 *
 * The fix keeps the SAME synchronous public API (`readCache` / `writeCache` /
 * `cacheFingerprint` / …) so the ~6 consumers don't change, but backs it with:
 *   - an in-memory `Map` mirror = the synchronous source of truth, and
 *   - IndexedDB (quota ~hundreds of MB, uniform mobile/desktop) for persistence.
 *
 * `writeCache` updates the mirror synchronously (so the data is available this
 * session no matter what) and fire-and-forgets the IndexedDB write. On boot,
 * `hydrateEntityCache(owner)` loads IndexedDB into the mirror — only when the
 * stored owner is the signed-in account — and dispatches `tyro:cache-updated`
 * per entity so already-mounted consumers re-render.
 *
 * Same-tab updates are signalled via the `tyro:cache-updated` CustomEvent.
 * (Cross-tab sync via the native `storage` event no longer fires for IndexedDB
 * writes — acceptable; the app is effectively single-tab. A BroadcastChannel
 * could restore it later if needed.)
 */

import { idbClear, idbDelete, idbGetAll, idbPut } from "./idbCache";

/** localStorage key prefix. Exported so the hooks that listen for cross-tab
 *  storage events match the same namespace instead of hardcoding it. */
export const KEY_PREFIX = "tyrotrade:dv:";

/** Custom event fired on the window after a cache write/clear so same-tab
 *  subscribers (`useCacheFingerprint` etc.) re-derive immediately. */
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
  /** ISO timestamp when this snapshot was captured */
  fetchedAt: string;
  /** Raw rows */
  value: T[];
  /** Server-reported total (may be undefined if `$count` wasn't requested) */
  totalCount?: number;
}

/** In-memory mirror — the SYNCHRONOUS source of truth for every reader.
 *  Keyed by the bare entitySet string. */
const mirror = new Map<string, EntityCacheEntry>();

export function readCache<T = Record<string, unknown>>(
  entitySet: string
): EntityCacheEntry<T> | null {
  const entry = mirror.get(entitySet);
  return entry ? (entry as EntityCacheEntry<T>) : null;
}

/**
 * Önbellekteki TEK bir satırı yamalar — Dataverse'e yazdıktan sonra arayüzün
 * anında doğruyu göstermesi için.
 *
 * Üç incelik var ve üçü de atlanırsa "kaydettim ama ekran eski" olur:
 *
 *  • **`fetchedAt` MUTLAKA tazelenir.** `useRealProjects` yeniden türetmeye
 *    `cacheFingerprint` ile karar veriyor ve o parmak izi
 *    `fetchedAt:satırSayısı`. Aynı damgayla yazarsak parmak izi değişmez,
 *    abone `setState`'i erken çıkar ve HİÇBİR ŞEY yeniden çizilmez. Yamada
 *    satır sayısı da değişmediği için tek ayırt edici budur.
 *  • **FormattedValue ek açıklaması SİLİNİR.** `composeProjects.pickFriendly`
 *    biçimlendirilmiş değeri ham değere TERCİH ediyor ve okuma istemcisi o
 *    ek açıklamaları istiyor. Eski açıklama yerinde kalsaydı yeni değeri
 *    sessizce maskelerdi — tarih alanlarında bu kesinlikle olurdu.
 *  • **Yeni dizi ve yeni giriş nesnesi.** `readCache` canlı mirror girdisini
 *    döndürüyor; yerinde değiştirmek React'ın göremeyeceği bir mutasyon olur.
 *
 * @returns satır bulunup yamandıysa `true`
 */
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

/**
 * Bir anahtara ait TÜM satırları taze kümeyle değiştirir — "yalnızca bu
 * projeyi yenile" için.
 *
 * `patchCachedRow` tek satırı yamalar; burada satır EKLENMİŞ ya da SİLİNMİŞ
 * de olabilir (bir projeye yeni sefer eklenmesi gibi), o yüzden eşleşenler
 * atılıp tazeler konur.
 *
 * `merge` kancası, sunucudan gelmeyen ama önbellekte YEREL olarak eklenmiş
 * alanları taşımak için: gemi satırlarına vessel-master'dan `mserp_vesselname`
 * ve `mserp_imonumber` ekleniyor (refreshAll.ts) ve taze satır bunları
 * taşımaz — kancasız yenileme gemi adını silerdi.
 *
 * `fetchedAt` tazelenir; parmak izi `fetchedAt:satırSayısı` olduğu için
 * aksi hâlde hiçbir abone yeniden çizmez.
 */
export function replaceCachedRowsFor<T extends Record<string, unknown>>(
  entitySet: string,
  keyField: string,
  keyValue: string,
  freshRows: T[],
  opts?: {
    /** Taze satırı öncekiyle eşlemek için kimlik alanı (birleştirme kancası). */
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

/**
 * Yazma sayacı — parmak izinin ASIL değişim ölçüsü.
 *
 * `cacheFingerprint` eskiden yalnızca `fetchedAt:satırSayısı` idi ve bu,
 * aynı şekli koruyan bir yazmayı GÖRÜNMEZ kılıyordu. Sahadaki örnek: gemi
 * adı zenginleştirmesi (`fetchVesselMasterAndEnrichShipCache`) satırları
 * gemi adı ve IMO ile yeniden yazıp `fetchedAt`i BİLEREK koruyor ve satır
 * sayısı değişmiyor — yani parmak izi harfi harfine aynı kalıyor ve o an
 * ekranda olan Sefer Takibi, gemi adları gelmiş olmasına rağmen yeniden
 * türetmiyordu. Sayaç her yazmada artar, dolayısıyla "aynı şekilde ama
 * farklı içerikle" yazılan bir kutu artık fark ediliyor.
 */
let writeSeq = 0;
const versions = new Map<string, number>();

export function writeCache<T = Record<string, unknown>>(
  entitySet: string,
  entry: EntityCacheEntry<T>
): { ok: boolean; reason?: string } {
  try {
    // The mirror is the synchronous source of truth: once set, the data is
    // available to every reader for the rest of the session regardless of
    // whether the async IndexedDB persistence below succeeds. This is what
    // removes the old "write failed → UI empty" class of bug.
    mirror.set(entitySet, entry as EntityCacheEntry);
    versions.set(entitySet, ++writeSeq);
    dispatchCacheUpdated(entitySet);
    // Persist asynchronously; a failure only costs cross-reload persistence,
    // not this session's render.
    void idbPut(entitySet, entry).catch((err) => {
      // eslint-disable-next-line no-console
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
  // Sahip kaydı geri yazılır; yoksa sonraki açılış bu oturumun yeni
  // verisini "sahipsiz" sayıp silerdi.
  void idbClear().then(persistOwner).catch(() => {});
  for (const k of keys) dispatchCacheUpdated(k);
}

/** Cheap change-detection fingerprint for the cache-fingerprint hooks.
 *  Changes whenever a slot is (re)written or cleared. Replaces the old
 *  `localStorage.getItem(...).slice(0, 80)` approach. */
export function cacheFingerprint(entitySet: string): string {
  const entry = mirror.get(entitySet);
  if (!entry) return "";
  // Sayaç ŞART: `fetchedAt` ve satır sayısı aynı kalarak içerik değişebiliyor
  // (bkz. `versions` açıklaması). O iki alan tek başına "değişti mi?"
  // sorusuna yanlış cevap veriyordu.
  return `${entry.fetchedAt}:${entry.value?.length ?? 0}:${versions.get(entitySet) ?? 0}`;
}

/** All cached entity sets + their `fetchedAt` — for the Veri Yönetimi diagnostics. */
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

/**
 * Önbelleğin sahibi — veriyi hangi hesabın token'ıyla çektiğimiz.
 *
 * Ayna, çıkışta bilerek SİLİNMİYOR (tekrar girişte anında veri için). Ama
 * aynı tarayıcıda başka biri girerse öncekinin satırlarını görmemeli:
 * Dataverse her kullanıcıya farklı satır gösterebilir ve segment kapsamı
 * zaten tam küme üzerinde istemcide uygulanıyor. Sahip kaydı verinin
 * yanında, aynı IndexedDB deposunda durur; depo elle temizlenince o da gider.
 */
export const OWNER_KEY = "__owner__";
let currentOwner: string | null = null;

function persistOwner(): void {
  if (currentOwner) void idbPut(OWNER_KEY, currentOwner).catch(() => {});
}

/**
 * Boot-time hydration. MUST run before (or as) the app renders data consumers.
 *
 * `owner` = the signed-in account whose token the freight fetches use
 * (`homeAccountId`). Rules:
 *   - no owner (signed out): nothing is loaded, nothing is deleted;
 *   - stored owner matches: every entry is loaded into the mirror;
 *   - stored owner differs or is missing (cache written before owners were
 *     recorded): the store is wiped and re-stamped — the page then shows its
 *     empty state and the normal refresh refills it.
 * Leftover pre-IndexedDB `localStorage` caches carry no owner; they are
 * removed, never loaded.
 *
 * Always resolves (never rejects) — if IndexedDB is unavailable the app simply
 * runs with an empty cache, prompting a refresh.
 */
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
    // localStorage unavailable — nothing to remove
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
    // eslint-disable-next-line no-console
    console.warn(
      `[entityCache] IndexedDB hydrate failed: ${
        err instanceof Error ? err.message : String(err)
      }. Running with an empty cache.`
    );
  }

  for (const es of mirror.keys()) dispatchCacheUpdated(es);
}
