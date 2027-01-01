/**
 * Oturum önbelleği — kişisel veriyi bellekte tutan her okuma buradan kurulur ve kendini kayda
 * geçirir; çıkışta (`lib/msal.js` › LOGOUT_SUCCESS — MSAL bunu öteki sekmelere de yayar) tek
 * çağrıyla hepsi silinir (`clearSessionCaches`). Yeni bir önbellek için msal.js'e satır eklenmez.
 *
 * - `createSessionCache({ ttlMs, maxEntries, name })`: anahtarlı değer + uçuştaki istek. `dedupe`
 *   aynı anahtarın ikinci isteğini ilkine bağlar; `commit` yalnız çıkıştan önce başlamış okumayı
 *   yazar (çıkıştan sonra dönen cevap bir sonraki kullanıcıya kalmasın). Hata önbelleğe girmez:
 *   yalnız `commit` edilen yazılır. Hata cevabı ayrıca kısa süre (`fail`, varsayılan 90 sn)
 *   hatırlanabilir: servis düşükken her sayfa açılışı aynı isteği yeniden atmasın (`failure`;
 *   Yenile `force`la geçer).
 * - `onSessionClear(fn)`: bu kalıba uymayan önbelleğin kendi silicisi.
 * - `PERSONAL_STORAGE`: kişisel veri taşıyan tarayıcı depo anahtarları. Depo sayfa yenilemesinden
 *   sağ çıkar, sahibi modül hiç yüklenmemiş olabilir — o yüzden burada yazılı ve hep silinir.
 */

type Clear = () => unknown

const clears = new Map<Clear, string>() // silici → ad (testte "kayıtlı mı" diye bakılır)

/** Çıkışta çağrılacak silici; dönen fonksiyon kaydı kaldırır. */
export function onSessionClear(fn: Clear, name: string = fn.name): () => boolean {
  clears.set(fn, name || "anonymous")
  return () => clears.delete(fn)
}

/** Kayıtlı silicilerin adları (test ve tanı için; veri içermez). */
export function sessionClearNames(): string[] {
  return [...clears.values()]
}

type StorageArea = "local" | "session"
type PersonalEntry =
  | { area: StorageArea; key: string; prefix?: never }
  | { area: StorageArea; prefix: string; key?: never }

export const PERSONAL_STORAGE = Object.freeze({
  // Tebrikler: başkalarının doğum günü ve ünvanı (12 saatlik depo).
  celebrations: { area: "local", key: "tyro-celebrations-v1" },
  // Yarım kalan talep formları (tutar, tarih, açıklama).
  requestDrafts: { area: "local", key: "tyro-request-drafts-v1" },
  // Kaldırılan Ortak saat widget'ının eski kaydı (iş arkadaşlarının adresleri): çıkışta silinir.
  commonTime: { area: "local", key: "tyro-common-time-v1" },
  // İETT widget'ının kayıtlı durakları (ev ve iş durağı konum bilgisidir) ve son bakışlar.
  iett: { area: "local", key: "tyro-iett-v1" },
  // Kendi profil fotoğrafım, etiketi ve son bakış zamanı.
  myPhoto: { area: "local", prefix: "tyro-photo-" },
  // Fotoğrafı olmayan iş arkadaşları (adresin özeti, 7 gün).
  noPhoto: { area: "local", key: "tyro-nophoto-v1" },
  // Self Servis kayıtlarının son okuması (izin, masraf, avans, bakiye): sekme kapanınca da gider.
  selfService: { area: "session", key: "tyro-ss-last-v1" },
  // Self Servis'te kapatılan akıllı uyarılar (hesap başına).
  dismissedAlerts: { area: "session", prefix: "tyro-ss-alerts-dismissed" },
  // Sohbete park edilmiş soru (toplantı konusu, düzenleyen).
  pendingAsk: { area: "session", key: "tyro:chat:pendingAsk" },
  // Otomatik yanıt sorusu: "bu izin için sorma" denen izinlerin, TYRO'nun kurduğu yanıtların
  // özeti ve son soru günü.
  oofAsk: { area: "local", key: "tyro-oof-ask-v1" },
  // Self Servis taleplerinin son görülen durumları (onay haberi ve onayda bekleme süresi için).
  requestWatch: { area: "local", key: "tyro-ss-watch-v1" },
  // Kadran notlarında "gördüm" denenler (konu anahtarı: talep, toplantı, hafta).
  kadranSeen: { area: "local", key: "tyro-kadran-seen-v1" },
  // Kadranda "istemiyorum" denen odak önerileri (bugünün boş aralıkları): başka hesaba kalmasın.
  kadranFocusSkip: { area: "local", key: "tyro-kadran-focus-skip-v1" },
  // İmzalı formu gönderilen izinlerin kimlikleri (İmzala & Mail ya da "Verdim").
  leaveFormSent: { area: "local", key: "tyro-leave-form-sent-v1" },
  // Çanın bekleyen sorusu (otomatik yanıt): sorunun özeti — başka hesaba kalmasın.
  bellNotice: { area: "local", key: "tyro-oof-notice-v1" },
  // TYRO'dan seçilen Teams durumu ve bitişi: başka hesaba "senin seçimin" diye kalmasın.
  presenceChoice: { area: "local", key: "tyro-presence-choice-v1" },
  // Karşılama kapsülünde bugün yapılan öneriler: başka hesaba "yapıldı" diye kalmasın.
  welcomeDone: { area: "local", key: "tyro-welcome-done-v1" },
  // Anasayfa kartlarının son görüntüsü (takvim, posta başlıkları, bugünün görevleri; gövde yok,
  // hesaba bağlı, yalnız aynı gün — `lib/snapshot`, ADR 0012).
  snapshots: { area: "local", prefix: "tyro-snap-" },
  // Oturum kaydının sekmeler arası ortak durumu (gezilen sayfalar ve süreler, `lib/sessionTracker`).
  appSession: { area: "local", key: "tyro-app-session-v2" },
  // tyroTicket raporunun talepleri (açan kişilerin adları; hesaba bağlı, sıkıştırılmış).
  tibotReport: { area: "local", key: "tyro-ticket-report-v1" },
} satisfies Record<string, PersonalEntry>)

function storeOf(area: StorageArea): Storage | null {
  try {
    return area === "session" ? window.sessionStorage : window.localStorage
  } catch {
    return null // depo kapalı ya da tarayıcı dışı: silinecek bir şey yok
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
      // Depo erişimi düştü: öteki kayıtlar yine silinsin.
    }
  }
}

/** Oturum bitti: kişisel depo anahtarları ve kayıtlı her önbellek silinir. */
export function clearSessionCaches(): void {
  wipeStorage()
  for (const fn of [...clears.keys()]) {
    try {
      const out = fn()
      // Silici söz döndürürse reddi yutulur (biri düşse de öbürleri işini yaptı).
      const thenable = out as { catch?: unknown } | null | undefined
      if (thenable && typeof thenable.catch === "function")
        (out as Promise<unknown>).catch(() => {})
    } catch {
      // Bir silici düşse de öbürleri çalışsın.
    }
  }
}

/** Hata cevabının hatırlanma süresi: kısa kesintiyi atlatacak kadar, düzeleni bekletmeyecek kadar. */
export const FAIL_MS = 90_000

export interface SessionCacheOptions {
  /** Taze sayılma süresi (ms); yoksa oturum boyu. */
  ttlMs?: number
  /** En çok kaç anahtar (eskisi düşer — 1 = tek hesaplık yuva). */
  maxEntries?: number
  /** Kayıttaki ad (test ve tanı). */
  name?: string
}

/** `commit(value)`: değeri yazar; arada çıkış olduysa yazmaz, `false` döner. */
export type Commit<V> = (value: V) => boolean

export interface SessionCache<K, V> {
  has(key: K): boolean
  /** Taze değer ya da `undefined`; `stale: true` süresi geçmişi de verir (ilk çizim için). */
  get(key: K, opts?: { stale?: boolean }): V | undefined
  /** `at`: değerin okunduğu an (ms; yoksa şimdi) — sekme deposundan geri yüklenen eski okuma. */
  set(key: K, value: V, at?: number): void
  delete(key: K): void
  /** Son hata cevabı (`{ value }`, süresi içinde) ya da `undefined`. Yenile (`force`) buna bakmaz. */
  failure(key: K): { value: unknown } | undefined
  /** Hata cevabını kısa süre hatırla; başarılı `set` onu siler. */
  fail(key: K, value: unknown, ms?: number): void
  /** Uçuştaki okuma ya da `undefined`. */
  pending(key: K): Promise<unknown> | undefined
  /** Aynı anahtarın uçuştaki okuması varsa (ve `share`) o döner; yoksa `load(commit)` başlar. */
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
  // Çıkışta artar: önceki oturumda başlamış okuma dönünce yazılmaz.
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
