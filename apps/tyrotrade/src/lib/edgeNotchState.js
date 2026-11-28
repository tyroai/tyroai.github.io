/**
 * Sağ kenar çentiği AÇIK mı — kullanıcı tutamaktan daraltabiliyor ve tarayıcı
 * bunu hatırlıyor. Varsayılan AÇIK: çentik Panel ve Sohbet'te posta · takvim ·
 * dosyaların tek yolu, yeni kullanıcı onu görmeli.
 *
 * `orbStyle.js`in deseni: localStorage + aynı sekme için özel olay (`storage`
 * yalnız BAŞKA sekmeleri haberdar eder).
 */
const KEY = "tyrotrade-edge-notch-v1"
const EVENT = "tyrotrade:edge-notch"
export const EDGE_NOTCH_FALLBACK = true

export function readEdgeNotchOpen() {
  if (typeof window === "undefined") return EDGE_NOTCH_FALLBACK
  try {
    const value = window.localStorage.getItem(KEY)
    return value == null ? EDGE_NOTCH_FALLBACK : value !== "closed"
  } catch {
    return EDGE_NOTCH_FALLBACK
  }
}

export function writeEdgeNotchOpen(open) {
  if (typeof window === "undefined") return
  try {
    window.localStorage.setItem(KEY, open ? "open" : "closed")
  } catch {
    // Depo kapalı: seçim bu oturumda görünür, yenilemede varsayılana döner.
  }
  window.dispatchEvent(new Event(EVENT))
}

export function subscribeEdgeNotch(callback) {
  window.addEventListener(EVENT, callback)
  window.addEventListener("storage", callback)
  return () => {
    window.removeEventListener(EVENT, callback)
    window.removeEventListener("storage", callback)
  }
}
