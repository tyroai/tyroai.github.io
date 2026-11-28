/**
 * Üretim hatalarının tek toplama noktası.
 *
 * GitHub Pages'te barınan bir SPA'nın sunucu logu yok: yakalanmayan bir hata
 * yalnızca kullanıcının konsoluna düşüyor ve biz ancak telefonla duyuyorduk.
 * Bu modül üç kaynağı tek yere bağlar — window.onerror, unhandledrejection
 * ve ErrorBoundary'lerin onError'ı — ve iki şey yapar:
 *
 *  1. Son hataları SESSION belleğinde tutar (destek çağrısında "Ayarlar'dan
 *     hata kaydını okuyun" diyebilmek için; PII yok, sekmeyle ölür).
 *  2. `VITE_ERROR_ENDPOINT` tanımlıysa oraya POST eder. Tanımlı değilse
 *     sessizce yalnızca yerelde tutar — uç nokta (ör. ücretsiz bir
 *     Cloudflare Worker) hazır olduğunda tek env değişkeniyle açılır,
 *     kod değişmez.
 *
 * Yük bilinçli olarak KÜÇÜK ve PII'SİZ: hata metni + yığının ilk satırları,
 * rota, sürüm, dil, tarayıcı. Kullanıcı adı/e-posta/veri YOK — hata kaydı
 * kişisel veri deposuna dönüşmesin.
 */

const ENDPOINT = import.meta.env.VITE_ERROR_ENDPOINT || ""
const VERSION = import.meta.env.VITE_APP_VERSION || "dev"
const RING_KEY = "tyrotrade-errors"
const RING_MAX = 20

// Aynı hatanın fırtınası tek kayda iner: render döngüsüne giren bir hata
// saniyede onlarca kez atılabiliyor ve hem ring'i hem ucu boğardı.
const seen = new Map() // message -> lastSentMs
const DEDUPE_MS = 30_000

function readRing() {
  try {
    return JSON.parse(sessionStorage.getItem(RING_KEY) || "[]")
  } catch {
    return []
  }
}

/** Destek için: Ayarlar ya da konsoldan okunabilir son hatalar. */
export function recentErrors() {
  return readRing()
}

export function reportError(error, context = {}) {
  const message = String(error?.message ?? error ?? "unknown")
  const now = Date.now()
  const last = seen.get(message)
  if (last && now - last < DEDUPE_MS) return
  seen.set(message, now)

  const entry = {
    message: message.slice(0, 500),
    // Yığının tamamı değil ilk beş satırı: dosya+satır teşhise yetiyor,
    // gerisi yük şişkinliği.
    stack: String(error?.stack ?? "").split("\n").slice(0, 5).join("\n"),
    route: typeof location !== "undefined" ? location.pathname : "",
    version: VERSION,
    lang: typeof document !== "undefined" ? document.documentElement.lang : "",
    ua: typeof navigator !== "undefined" ? navigator.userAgent.slice(0, 120) : "",
    at: new Date(now).toISOString(),
    ...context,
  }

  try {
    const ring = readRing()
    ring.push(entry)
    sessionStorage.setItem(RING_KEY, JSON.stringify(ring.slice(-RING_MAX)))
  } catch {
    /* storage kapalı — yalnızca konsol */
  }

  if (ENDPOINT) {
    try {
      // sendBeacon: sayfa kapanırken bile gider ve asla kendi hatasını atmaz.
      const blob = new Blob([JSON.stringify(entry)], { type: "application/json" })
      if (!navigator.sendBeacon?.(ENDPOINT, blob)) {
        void fetch(ENDPOINT, { method: "POST", body: blob, keepalive: true }).catch(() => {})
      }
    } catch {
      /* raporlama asla uygulamayı bozmaz */
    }
  }
}

let installed = false

/** main.jsx'te bir kez çağrılır. */
export function installGlobalErrorReporting() {
  if (installed || typeof window === "undefined") return
  installed = true
  window.addEventListener("error", (e) => {
    reportError(e.error ?? e.message, { source: "window.onerror" })
  })
  window.addEventListener("unhandledrejection", (e) => {
    reportError(e.reason, { source: "unhandledrejection" })
  })
}
