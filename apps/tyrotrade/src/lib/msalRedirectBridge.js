/**
 * MSAL v5'in redirect bridge'i.
 *
 * v5 popup ve gizli iframe akışlarında cevabı URL'den okumuyor: açan pencere
 * `waitForBridgeResponse` ile bir BroadcastChannel'ı dinliyor ve o kanala yalnız
 * `@azure/msal-browser/redirect-bridge` yazıyor. O modülü redirect URI'deki
 * sayfanın (uygulamanın kökü) çalıştırması gerekiyor. Çalıştırılmazsa sessiz
 * yenileme her seferinde 10 sn bekleyip `timed_out` ile düşer ve popup açık kalır.
 * Ayrıntı: `docs/integrations/auth-msal.md`.
 *
 * Tam sayfa redirect akışına (giriş, sessiz SSO) dokunulmaz: orada cevabı
 * `main.jsx`teki `handleRedirectPromise` işliyor. Karar pencereye göre verilir,
 * cevabın türüne göre değil.
 */

/** Adreste bir auth cevabı var mı? (`index.html`teki kalıbın aynısı.) */
const AUTH_RESPONSE = /[?#].*(code=|error=|state=)/

/**
 * MSAL popup'ları `msal.<clientId>.…` adıyla açar (`POPUP_NAME_PREFIX`). Yalnız
 * `window.opener`a bakmak yetmez: başka siteden yeni sekmede açılan bir girişte
 * de `opener` dolu olur ve o kişi uygulamaya giremezdi.
 */
const POPUP_NAME_PREFIX = "msal."

/**
 * Bu pencere MSAL'ın mı (gizli yenileme iframe'i ya da MSAL popup'ı)? Öyleyse
 * uygulama burada açılmaz; pencerenin tek işi cevabı açan pencereye iletmek.
 */
export function isMsalOwnedWindow(win = typeof window === "undefined" ? undefined : window) {
  if (!win) return false
  if (win.__MSAL_RENEWAL_FRAME__) return true
  if (!AUTH_RESPONSE.test(String(win.location?.href ?? ""))) return false
  const inIframe = Boolean(win.parent && win.parent !== win)
  const inMsalPopup = Boolean(
    win.opener &&
      win.opener !== win &&
      typeof win.name === "string" &&
      win.name.indexOf(POPUP_NAME_PREFIX) === 0,
  )
  return inIframe || inMsalPopup
}

/**
 * Cevabı açan pencereye yayınlar; köprü pencereyi kendisi kapatır (iframe'i
 * MSAL söker). Köprü düşerse de pencere kapatılır: açık kalan popup,
 * kullanıcının "yeni pencerede site açıldı" diye gördüğü şeyin ta kendisi.
 */
export async function runMsalRedirectBridge() {
  try {
    const { broadcastResponseToMainFrame } = await import("@azure/msal-browser/redirect-bridge")
    await broadcastResponseToMainFrame()
  } catch (err) {
    console.info("[msal] redirect bridge failed:", err?.errorCode || err?.message || err)
    try {
      window.close()
    } catch {
      // kapatılamıyorsa yapılacak bir şey yok
    }
  }
}
