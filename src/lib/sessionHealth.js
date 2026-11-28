import { isSilentRenewalFailure, probeSession } from "./sessionExpiry"

/**
 * Çalışırken oturum sağlığı (her sayfada tek uyarı: `layout/SessionExpiredBanner`). Açılıştaki
 * yoklama (`main.jsx`, `lib/sessionExpiry`) yalnız uygulama açılırken soruyor; sekme günlerce açık
 * kalınca tarayıcı uygulamasının yenileme anahtarı (24 saat) biter ve istekler tek tek düşer.
 *
 * Yoklamayı tetikleyenler (zamanlayıcı yok, yalnız olay):
 * - token alınamadı (MSAL `ACQUIRE_TOKEN_FAILURE`: etkileşim isteyen hata ya da sessiz yenilemenin
 *   zaman aşımı), görevli (`api/tyro`) ya da Graph 401 (`suspectSession`);
 * - sekme uzun aradan sonra yeniden kullanıldı: arka planda kaldı ya da bilgisayar uyudu
 *   (`watchSession`, `IDLE` sonrası ilk görünme ya da dokunuş);
 * - yoklama "bilinmiyor" dediyse (ağ hazır değil) ağ geri gelince bir kez daha.
 *
 * Yoklama girişin kendi kapsamıyla, zorla yenileme (`probeSession`). Aynı anda tek, dakikada en
 * çok bir. Bir Microsoft 365 kapsamının belirteci "yeniden giriş" diye alınamadıysa (`scopes`)
 * yoklama O kapsamla yapılır ve kendi bekleme süresiyle: giriş kapsamı yenilenip posta, görev, not
 * kapsamları yenilenemediğinde (koşullu erişim, ek doğrulama) şerit açılmıyor, kartlar tek tek
 * "oturum yenilenemedi" diyordu. Onaysız kapsam yoklamada "bilinmiyor" sayılır (şerit açılmaz).
 * Yeniden girilince uyarı kalkar.
 */
const COOLDOWN = 60_000
const IDLE = 30 * 60_000
let expired = false
let checking = false
let lastCheck = -Infinity
let retryOnline = false
const listeners = new Set()
// Kapsamla yoklamanın son zamanı (kapsam kümesi başına): genel yoklamanın beklemesine takılmaz.
const scopeChecks = new Map()

export const isSessionExpired = () => expired

export function subscribeSession(cb) {
  listeners.add(cb)
  return () => listeners.delete(cb)
}

function set(next) {
  if (expired === next) return
  expired = next
  for (const cb of listeners) cb()
}

/**
 * Kuşkusuz süre dolması — yoklamaya gerek yok: yenileme anahtarı bitti ya da hiç yok, ya da sessiz
 * yenilemenin gizli çerçevesi dönmedi (anahtar işe yaramadı ve çerçeve de yenileyemedi; yoklama aynı
 * yolu 10 sn daha bekleyip aynı yere varırdı). `error` yalnız MSAL olayından gelir (`lib/msal`).
 */
const CERTAIN = /refresh_token_expired|no_tokens_found/
const certain = (error) => CERTAIN.test(error?.errorCode ?? "") || isSilentRenewalFailure(error)

// Eski boolean yoklamalar (testler) ve üç cevaplı `probeSession` aynı biçime.
const verdictOf = (v) => (v === true ? "alive" : v === false ? "dead" : v)

/**
 * Bir token alınamadı ya da istek 401 döndü: oturum dolmuş mu, bir kez sına. `error` kesin bir
 * süre dolmasıysa (`CERTAIN`) şerit yoklamasız açılır. `scopes`: belirteci alınamayan kapsamlar
 * (verilirse yoklama onlarla, `suspectScopes`).
 * @param {unknown} instance
 * @param {number} [now]
 * @param {(instance: unknown, scopes?: string[]) => Promise<unknown>} [probe]
 * @param {unknown} [error]
 * @param {string[] | null} [scopes]
 */
export async function suspectSession(
  instance,
  now = Date.now(),
  probe = probeSession,
  error = null,
  scopes = null,
) {
  if (certain(error)) {
    set(true)
    return
  }
  if (scopes?.length) return suspectScopes(instance, now, probe, scopes)
  if (checking || expired || now - lastCheck < COOLDOWN) return
  checking = true
  lastCheck = now
  try {
    const verdict = verdictOf(await probe(instance))
    // Bilinmiyor: karar verilmez; ağ gelince ya da sonraki kuşkuda yeniden sorulur.
    retryOnline = verdict === "unknown"
    if (retryOnline) lastCheck = -Infinity
    else set(verdict === "dead")
  } finally {
    checking = false
  }
}

/** Bir kapsamın belirteci "yeniden giriş" diye alınamadı: o kapsamla sına (kapsam başına dakikada bir). */
async function suspectScopes(instance, now, probe, scopes) {
  if (expired) return
  const key = [...scopes].sort().join(" ")
  if (now - (scopeChecks.get(key) ?? -Infinity) < COOLDOWN) return
  scopeChecks.set(key, now)
  if (verdictOf(await probe(instance, scopes)) === "dead") set(true)
}

/** Yeniden girildi ya da çıkıldı: uyarı kalkar, sonraki hata yeniden sınanır. */
export function sessionRestored() {
  scopeChecks.clear()
  lastCheck = -Infinity
  retryOnline = false
  set(false)
}

/**
 * Uzun aradan dönüşte yoklama. Sekme `IDLE`den uzun gizli kaldıysa görünür olunca; bilgisayar
 * uyuyup sekme görünür kaldıysa (görünürlük olayı gelmez) ilk dokunuş ya da tuşta. Ağ geri
 * gelince yalnız önceki yoklama "bilinmiyor" dediyse. Kaldırıcı döner.
 */
export function watchSession(instance, win = globalThis.window, now = () => Date.now()) {
  if (!win?.addEventListener) return () => {}
  const doc = win.document
  let lastSeen = now()
  const seen = () => {
    const t = now()
    if (t - lastSeen >= IDLE) suspectSession(instance, t)
    lastSeen = t
  }
  const onVisibility = () => {
    if (doc?.visibilityState === "hidden") lastSeen = now()
    else seen()
  }
  const onOnline = () => {
    if (retryOnline) suspectSession(instance, now())
  }
  const opts = { passive: true, capture: true }
  doc?.addEventListener("visibilitychange", onVisibility)
  win.addEventListener("pointerdown", seen, opts)
  win.addEventListener("keydown", seen, opts)
  win.addEventListener("online", onOnline)
  return () => {
    doc?.removeEventListener("visibilitychange", onVisibility)
    win.removeEventListener("pointerdown", seen, opts)
    win.removeEventListener("keydown", seen, opts)
    win.removeEventListener("online", onOnline)
  }
}
