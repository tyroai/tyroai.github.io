import { useSyncExternalStore } from "react"

/**
 * Tarayıcı çevrimiçi mi?
 *
 * ⚠️ `navigator.onLine` "internet var" DEMEK DEĞİLDİR — yalnızca bir ağ
 * arayüzünün bağlı olduğunu söyler. Otel wifi'sine bağlı ama dışarı
 * çıkamayan bir cihaz `true` döner. Bu yüzden `false` GÜVENİLİR (kesin
 * çevrimdışı), `true` ise yalnızca bir ipucudur: uygulama buna dayanıp
 * "bağlantın var" demez, sadece çevrimdışıyken UYARIR.
 *
 * `useSyncExternalStore`: durum React'in dışında (tarayıcı olayları), bir
 * effect + state ikilisi yerine doğrudan abone olunuyor.
 */
function subscribe(callback) {
  window.addEventListener("online", callback)
  window.addEventListener("offline", callback)
  return () => {
    window.removeEventListener("online", callback)
    window.removeEventListener("offline", callback)
  }
}

export function useOnline() {
  return useSyncExternalStore(
    subscribe,
    () => navigator.onLine,
    // Sunucuda/ilk boyamada çevrimiçi varsayılır: yanlış bir "çevrimdışı"
    // şeridi, olmayan bir sorunu bildirmek olurdu.
    () => true,
  )
}
