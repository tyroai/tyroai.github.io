import { STATUS } from "@/lib/graph"
import { onSessionClear } from "@/lib/sessionCache"

/**
 * Widget'ların ortak bellek önbelleği (posta konusu, belge adı, ekip durumu,
 * Planner işleri — kişisel veri): yalnız BAŞARILI okuma saklanır, aynı anda
 * gelen ikinci istek ilkini bekler, çıkışta silinir (`lib/sessionCache`).
 */
const cache = new Map()
// Çıkışta artar: çıkıştan önce başlayıp sonra biten okuma (öteki sekmeden çıkışta sayfa
// yenilenmez) silinmiş önbelleğe yazılmasın.
let generation = 0
// Header tepsisinin yüzleri yalnız bellekteki son okumayı gösterir: yeni okuma gelince haber ver.
const watchers = new Set()
const notify = () => {
  for (const fn of watchers) fn()
}

// Okunamayan cevap (izin yok, hata) bu kadar hatırlanır: kart her açılışta aynı hatayı yeniden
// istemesin. Kartın Yenile'si yeni anahtarla (`useWidgetData` sayacı) bunu atlar.
const FAIL_MS = 90_000

export function cached(key, ttl, load) {
  const hit = cache.get(key)
  if (hit?.promise) return hit.promise
  if (hit?.failed && Date.now() - hit.at < FAIL_MS) return Promise.resolve(hit.value)
  if (hit && !hit.failed && Date.now() - hit.at < ttl) return Promise.resolve(hit.value)
  const gen = generation
  const promise = load().then(
    (value) => {
      if (gen !== generation) return value
      if (value?.status === STATUS.ready) cache.set(key, { at: Date.now(), value })
      else cache.set(key, { at: Date.now(), value, failed: true })
      notify()
      return value
    },
    () => {
      const value = { status: STATUS.error }
      if (gen === generation) cache.set(key, { at: Date.now(), value, failed: true })
      return value
    },
  )
  cache.set(key, { ...hit, promise })
  return promise
}

/** Yenile: bu anahtarın okuması (ve hatası) unutulur, bir sonraki `cached` kaynağa sorar. */
export function forgetWidget(key) {
  cache.delete(key)
}

export function clearWidgetCache() {
  generation += 1
  cache.clear()
  notify()
}
onSessionClear(clearWidgetCache)

/**
 * Bir widget'ın bellekteki en yeni başarılı okuması (`prefix`: "<hesap>:<widget>:"); yoksa
 * `null`. İstek atmaz — tepsi yüzleri için (`useWidgetData` anahtarı yenilemeyle değişir).
 */
export function peekWidget(prefix) {
  let best = null
  for (const [key, hit] of cache) {
    if (key.startsWith(prefix) && hit.value && !hit.failed && (!best || hit.at > best.at))
      best = hit
  }
  return best?.value ?? null
}

export function watchWidgetCache(fn) {
  watchers.add(fn)
  return () => watchers.delete(fn)
}

/**
 * Bellekteki okumaları yerinde günceller (`fn(value)` → yeni değer) — kartta yapılan bir değişiklik
 * (ör. tamamlanan Planner işi) kart yeniden açılınca eski okumadan geri gelmesin.
 */
export function updateWidget(prefix, fn) {
  for (const [key, hit] of cache) {
    if (key.startsWith(prefix) && hit.value && !hit.failed)
      cache.set(key, { ...hit, value: fn(hit.value) })
  }
  notify()
}
