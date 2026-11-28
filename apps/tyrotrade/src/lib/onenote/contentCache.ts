/**
 * OneNote sayfa içeriğinin bellek önbelleği (kişisel içerik): kısa ömürlü, sınırlı, aynı anahtarın
 * uçuştaki isteği paylaşılır. Çıkışta silinir (`lib/msal.js` › LOGOUT zinciri → `clearOneNoteCache`);
 * çıkıştan ÖNCE başlamış okumanın cevabı çıkıştan sonra yazılmaz (bir sonraki kullanıcıya kalmasın).
 */
interface Entry<V> {
  value: V
  at: number
}

export interface ContentCache<K, V> {
  get(key: K): V | undefined
  set(key: K, value: V): void
  delete(key: K): void
  dedupe(key: K, load: (commit: (value: V) => void) => Promise<V>): Promise<V>
  clear(): void
}

const registry = new Set<() => void>()
let epoch = 0

/** Çıkışta çağrılır: bütün OneNote önbellekleri boşalır, uçuştaki okumalar yazamaz. */
export function clearOneNoteCache(): void {
  epoch++
  for (const clear of registry) clear()
}

export function createContentCache<K, V>({ ttlMs, maxEntries }: { ttlMs: number; maxEntries: number }): ContentCache<K, V> {
  const store = new Map<K, Entry<V>>()
  const flying = new Map<K, Promise<V>>()
  const clear = () => {
    store.clear()
    flying.clear()
  }
  registry.add(clear)
  const put = (key: K, value: V) => {
    store.set(key, { value, at: Date.now() })
    while (store.size > maxEntries) store.delete(store.keys().next().value as K)
  }
  return {
    set: put,
    get(key) {
      const hit = store.get(key)
      if (!hit) return undefined
      if (Date.now() - hit.at > ttlMs) {
        store.delete(key)
        return undefined
      }
      return hit.value
    },
    delete: (key) => void store.delete(key),
    dedupe(key, load) {
      const live = flying.get(key)
      if (live) return live
      const started = epoch
      const run = load((value) => {
        if (started !== epoch) return
        put(key, value)
      }).finally(() => flying.delete(key))
      flying.set(key, run)
      return run
    },
    clear,
  }
}
