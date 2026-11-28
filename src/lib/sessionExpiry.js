import { InteractionRequiredAuthError, InteractionType } from "@azure/msal-browser"

/**
 * "Oturum öldü mü?" — ve öldüyse temiz bir giriş ekranı.
 *
 * Sessiz SSO sayesinde kullanıcı ertesi gün login görmeden içeri giriyor.
 * Ama MSAL'in önbelleğinde HESAP durması, o hesabın YENİLEME BELİRTECİNİN
 * hâlâ geçerli olduğu anlamına gelmez. Belirteç ölmüşse uygulama açılıyor,
 * görünüşte giriş yapılmış oluyor, sonra parça parça çöküyor:
 *
 *   • `useIsUnderManager` hiçbir kapsam için belirteç alamıyor → BT
 *     kilitli görünüyor,
 *   • `copilot.js` sessiz alım başarısız olunca `acquireTokenPopup`a düşüyor
 *     → mesaj gönderilemiyor ve ekranın ortasında bir popup beliriyor.
 *
 * Kullanıcı bunu "token süresi doldu, çıkış yapıp gireyim" diye okumaz;
 * uygulamanın bozulduğunu düşünür. Bu modül kararı ÖNCEDEN verir: belirteç
 * ölmüşse yerel oturum silinir ve normal giriş akışına düşülür.
 *
 * Üç şeyi ayırmak zorunda:
 *
 *  • **Ölmüş oturum** — etkileşim gerektiren hata. Tek eylem gerektiren durum.
 *  • **Onaysız kapsam** — `GroupMember.Read.All` gibi admin onayı bekleyen
 *    kapsamlar da InteractionRequired atar. Bunlar için ÇIKIŞ YAPILMAZ:
 *    tasarımı gereği kapalı düşerler (admin sekmeleri gizli, kısıtlı asistan
 *    kilitli) ve oturum gayet sağlamdır. Bu yüzden sonda YALNIZCA girişin
 *    kendi kapsamı kullanılır, hook'ların istediği kapsamlar değil.
 *  • **Ağ yok** — çevrimdışı bir tarayıcıda her alım başarısız olur. Onu
 *    süre dolması sanıp kullanıcıyı atmak, uçaktaki birini uygulamadan eder.
 */

// MSAL sınıfı her zaman gelmiyor (bazı yollar düz `AuthError` atıyor), o
// yüzden kod listesi de kontrol edilir.
const INTERACTION_CODES = new Set([
  "interaction_required",
  "login_required",
  "consent_required",
  "invalid_grant",
  "no_tokens_found",
  // Yenileme anahtarının süresi doldu (MSAL bazen düz `AuthError` atıyor): bu kod listede
  // yokken şerit hiç çıkmıyor, kullanıcı yalnız boş kartlar görüyordu.
  "refresh_token_expired",
])

export function isInteractionRequired(err) {
  if (!err) return false
  if (err instanceof InteractionRequiredAuthError) return true
  return INTERACTION_CODES.has(err.errorCode)
}

// Yenileme anahtarı bitince MSAL gizli bir çerçeveyle (iframe) sessizce yeniler. Tarayıcı Entra
// çerezini çerçeveye vermezse (üçüncü taraf çerez engeli, uyuyan sekme) çerçeve dönmez: hata
// etkileşim kodu değil zaman aşımıdır (5.x'te `timed_out`, eskilerde `monitor_window_timeout`).
// Sessiz alımda çerçeveye yalnız yenileme anahtarı işe yaramayınca gidilir; yani oturum kişinin
// dokunuşu olmadan yenilenemez — süre dolmasıyla aynı. Açılır pencerenin zaman aşımı başka şey:
// bu kodlar yalnız sessiz alımda okunur.
const SILENT_RENEWAL_CODES = new Set([
  "timed_out",
  "monitor_window_timeout",
  "iframe_closed_prematurely",
  "redirect_bridge_empty_response",
])

/** Kapsam onaylı değil (kişi ya da yönetici onayı): yeniden giriş çözmez, oturum sağlam. */
const CONSENT = /consent_required|AADSTS6500[14]|AADSTS9009[45]/
export function isConsentMissing(err) {
  if (!err) return false
  // `errorCause` ile aynı alanlar: MSAL 5 `message`ı kendi bağlantısıyla değiştiriyor, AADSTS
  // numarası `errorMessage`ta gelir.
  const text = [err.errorCode, err.subError, err.errorMessage, err.message].filter(Boolean)
  return CONSENT.test(text.join(" "))
}

export function isSilentRenewalFailure(err) {
  return Boolean(err) && SILENT_RENEWAL_CODES.has(err.errorCode)
}

/**
 * MSAL'in "token alınamadı" olayı oturumun düştüğünü mü söylüyor: etkileşim isteyen hata ya da
 * sessiz alımda gizli çerçevenin dönmemesi (`isSilentRenewalFailure`).
 */
export function signalsExpiry(error, interactionType) {
  return (
    isInteractionRequired(error) ||
    (interactionType === InteractionType.Silent && isSilentRenewalFailure(error))
  )
}

// Girişin kendi kapsamı — `loginRequest`'i OLDUĞU GİBİ geçirmiyoruz: içinde
// `prompt: "select_account"` ve `extraScopesToConsent` var, ikisi de sessiz
// alımın işi değil.
const PROBE_SCOPES = ["User.Read"]

/**
 * Yenileme belirteci hâlâ yaşıyor mu?
 *
 * `forceRefresh` ŞART: onsuz MSAL önbellekteki erişim belirtecini döner ve
 * ölü bir yenileme belirteci bir saat daha fark edilmez — kullanıcı tam da o
 * saat içinde sohbete girip popup'ı yerdi.
 *
 * Şüphede kalırsa YAŞIYOR der. Yanlış "öldü" kararı kullanıcıyı işinin
 * ortasında dışarı atar; yanlış "yaşıyor" kararı ise bugünkü davranıştır.
 */
/**
 * SÜRE SINIRI BURADA DEĞİL, ÇAĞIRANDA.
 *
 * Bir süre bu fonksiyonun içinde 1,5 saniyelik bir yarış vardı; sebebi iyiydi
 * (açılışta bu soru ilk boyamayı bekletiyor ve cevapsız kalırsa kullanıcı
 * süresiz beyaz ekrana bakıyor), ama yeri yanlıştı: aynı fonksiyonu
 * `copilot.js` de ÇALIŞMA ANINDA, mesaj gönderilmeden hemen önce çağırıyor.
 * Orada bekletilen bir ilk boyama yok; orada doğru cevabı beklemek daha iyi,
 * çünkü "yavaş ama ölü" bir oturumu aceleyle YAŞIYOR saymak tam da bu
 * kontrolün önlemek için var olduğu popup'ı geri getirir.
 *
 * Açılış tarafı sınırı kendi çağrısında koyar — bkz. `src/main.jsx`.
 */
export async function isSessionAlive(instance) {
  return (await probeSession(instance)) !== "dead"
}

/**
 * Üç cevaplı yoklama: `"alive"`, `"dead"` (etkileşim gereken hata) ya da `"unknown"` (çevrimdışı,
 * ağ ya da sunucu hatası). Çalışırken şerit (`lib/sessionHealth`) "bilinmiyor"u ayırır: uykudan
 * dönüşte ağ hazır olmadan sorulan soru "yaşıyor" sayılıp bir daha sorulmuyordu.
 */
export async function probeSession(instance, scopes = PROBE_SCOPES) {
  const account = instance.getActiveAccount() ?? instance.getAllAccounts()[0]
  if (!account) return "alive" // doğrulanacak oturum yok
  if (typeof navigator !== "undefined" && navigator.onLine === false) return "unknown"

  try {
    await instance.acquireTokenSilent({
      scopes,
      account,
      forceRefresh: true,
    })
    return "alive"
  } catch (err) {
    // Onaysız kapsam (kişi ya da yönetici onaylamamış) oturumun ölümü değil: şerit açılmaz.
    if (isConsentMissing(err)) return "unknown"
    // Yoklama sessiz alımdır: gizli çerçevenin dönmemesi de ölü oturum (`isSilentRenewalFailure`).
    if (!isInteractionRequired(err) && !isSilentRenewalFailure(err)) {
      // Ağ hatası, sunucu hatası, bilinmeyen — dokunma.
      console.info(
        "[session] belirteç tazelenemedi ama süre dolması değil:",
        err?.errorCode || err?.message || err,
      )
      return "unknown"
    }
    console.info("[session] yenileme belirteci ölü:", err?.errorCode || err?.message)
    return "dead"
  }
}

/**
 * Yerel oturumu siler. YÖNLENDİRMEZ — çağıran ne yapacağına kendi karar verir.
 *
 * `logoutRedirect` DEĞİL, çünkü o Entra oturumunu da kapatır: tarayıcıdaki
 * Entra oturumu çoğu zaman bizim yenileme belirtecimizden uzun yaşar, ve onu
 * ayakta bırakırsak sessiz SSO kullanıcıyı hiçbir şey yazdırmadan geri
 * alabilir. Ayrıca `markSignedOut()` ÇAĞRILMAZ — o işaret "kullanıcı bilerek
 * çıktı" demektir ve sessiz SSO'yu bastırır; süre dolması bilinçli bir çıkış
 * değildir.
 */
export async function clearLocalSession(instance) {
  try {
    await instance.clearCache()
  } catch (err) {
    console.warn("[session] önbellek temizlenemedi:", err?.message || err)
  }
}
