
type Clear = () => unknown

const clears = new Map<Clear, string>()

export function onSessionClear(fn: Clear, name: string = fn.name): () => boolean {
  clears.set(fn, name || "anonymous")
  return () => clears.delete(fn)
}

export function sessionClearNames(): string[] {
  return [...clears.values()]
}

type StorageArea = "local" | "session"
type PersonalEntry =
  | { area: StorageArea; key: string; prefix?: never }
  | { area: StorageArea; prefix: string; key?: never }

export const PERSONAL_STORAGE = Object.freeze({
  celebrations: { area: "local", key: "tyro-celebrations-v1" },
  requestDrafts: { area: "local", key: "tyro-request-drafts-v1" },
  commonTime: { area: "local", key: "tyro-common-time-v1" },
  iett: { area: "local", key: "tyro-iett-v1" },
  myPhoto: { area: "local", prefix: "tyro-photo-" },
  noPhoto: { area: "local", key: "tyro-nophoto-v1" },
  selfService: { area: "session", key: "tyro-ss-last-v1" },
  dismissedAlerts: { area: "session", prefix: "tyro-ss-alerts-dismissed" },
  pendingAsk: { area: "session", key: "tyro:chat:pendingAsk" },
  oofAsk: { area: "local", key: "tyro-oof-ask-v1" },
  requestWatch: { area: "local", key: "tyro-ss-watch-v1" },
  kadranSeen: { area: "local", key: "tyro-kadran-seen-v1" },
  kadranFocusSkip: { area: "local", key: "tyro-kadran-focus-skip-v1" },
  leaveFormSent: { area: "local", key: "tyro-leave-form-sent-v1" },
  bellNotice: { area: "local", key: "tyro-oof-notice-v1" },
  presenceChoice: { area: "local", key: "tyro-presence-choice-v1" },
  welcomeDone: { area: "local", key: "tyro-welcome-done-v1" },
  snapshots: { area: "local", prefix: "tyro-snap-" },
  appSession: { area: "local", key: "tyro-app-session-v2" },
  tibotReport: { area: "local", key: "tyro-ticket-report-v1" },
} satisfies Record<string, PersonalEntry>)

function storeOf(area: StorageArea): Storage | null {
  try {
    return area === "session" ? window.sessionStorage : window.localStorage
  } catch {
    return null
  }
}

function wipeStorage(): void {
  for (const entry of Object.values(PERSONAL_STORAGE) as PersonalEntry[]) {
    try {
      const store = storeOf(entry.area)
      if (!store) continue
      if (entry.key) store.removeItem(entry.key)
      const { prefix } = entry
      if (!prefix) continue
      const hits: string[] = []
      for (let i = 0; i < store.length; i += 1) {
        const k = store.key(i)
        if (k?.startsWith(prefix)) hits.push(k)
      }
      for (const k of hits) store.removeItem(k)
    } catch {
    }
  }
}

export function clearSessionCaches(): void {
  wipeStorage()
  for (const fn of [...clears.keys()]) {
    try {
      const out = fn()
      const thenable = out as { catch?: unknown } | null | undefined
      if (thenable && typeof thenable.catch === "function")
        (out as Promise<unknown>).catch(() => {})
    } catch {
    }
  }
}

export const FAIL_MS = 90_000

export interface SessionCacheOptions {
  ttlMs?: number
  maxEntries?: number
  name?: string
}

export type Commit<V> = (value: V) => boolean

export interface SessionCache<K, V> {
  has(key: K): boolean
  get(key: K, opts?: { stale?: boolean }): V | undefined
  set(key: K, value: V, at?: number): void
  delete(key: K): void
  failure(key: K): { value: unknown } | undefined
  fail(key: K, value: unknown, ms?: number): void
  pending(key: K): Promise<unknown> | undefined
  dedupe<R>(
    key: K,
    load: (commit: Commit<V>) => R | Promise<R>,
    opts?: { share?: boolean },
  ): Promise<R>
  clear(): void
}

export function createSessionCache<K = string, V = unknown>({
  ttlMs = Infinity,
  maxEntries = Infinity,
  name,
}: SessionCacheOptions = {}): SessionCache<K, V> {
  const values = new Map<K, { at: number; value: V }>()
  const pending = new Map<K, Promise<unknown>>()
  const failures = new Map<K, { until: number; value: unknown }>()
  let generation = 0
  const fresh = (hit: { at: number } | undefined): boolean =>
    Boolean(hit) && Date.now() - (hit as { at: number }).at < ttlMs

  const cache: SessionCache<K, V> = {
    has: (key) => fresh(values.get(key)),
    get(key, { stale = false } = {}) {
      const hit = values.get(key)
      return hit && (stale || fresh(hit)) ? hit.value : undefined
    },
    set(key, value, at = Date.now()) {
      failures.delete(key)
      values.delete(key)
      values.set(key, { at, value })
      while (values.size > maxEntries) values.delete(values.keys().next().value as K)
    },
    delete(key) {
      values.delete(key)
    },
    failure(key) {
      const hit = failures.get(key)
      if (!hit) return undefined
      if (Date.now() < hit.until) return { value: hit.value }
      failures.delete(key)
      return undefined
    },
    fail(key, value, ms = FAIL_MS) {
      failures.set(key, { until: Date.now() + ms, value })
    },
    pending: (key) => pending.get(key),
    dedupe<R>(key: K, load: (commit: Commit<V>) => R | Promise<R>, { share = true } = {}) {
      if (share && pending.has(key)) return pending.get(key) as Promise<R>
      const gen = generation
      const commit: Commit<V> = (value) => {
        if (gen !== generation) return false
        cache.set(key, value)
        return true
      }
      const promise: Promise<R> = Promise.resolve(load(commit)).finally(() => {
        if (pending.get(key) === promise) pending.delete(key)
      })
      pending.set(key, promise)
      return promise
    },
    clear() {
      values.clear()
      pending.clear()
      failures.clear()
      generation += 1
    },
  }
  onSessionClear(cache.clear, name)
  return cache
}
