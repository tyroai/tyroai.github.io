import { useCallback, useEffect, useRef, useState } from "react"
import { useLocation } from "react-router-dom"
import { toast } from "sonner"
import { useRegisterSW } from "virtual:pwa-register/react"
import { useLocale } from "@/hooks/useLocale"
import { UpdateToast } from "./UpdateToast"
import { pageIsLatest } from "@/lib/pageBuild"

/**
 * "Yeni sürüm hazır" bildirimi. Kendi çizmez — bir kart açar
 * (`UpdateToast`, uygulamanın koyu bildirim yüzeyi).
 *
 * ─── NEDEN GEREKLİ (YAŞANMIŞ) ────────────────────────────────────────────
 *
 * Servis çalışanı `registerType: "autoUpdate"` ile kuruluydu: yeni sürüm
 * arka planda iniyor ama AÇIK SEKME eski kodu çalıştırmaya devam ediyor.
 * Kullanıcı sekmesini günlerce kapatmıyorsa günlerce eski sürümde kalıyor
 * ve bunu HİÇBİR YERDEN öğrenemiyor.
 *
 * 2026-08-29'da bu bizzat teşhisi bozdu: bir düzeltme 23:31'de yayına
 * çıktı, kullanıcının oturumu eski paketle koştu ve özelliğin çalışıp
 * çalışmadığını saatlerce ayırt edemedik — kod canlıydı, tarayıcı değildi.
 *
 * ─── NEDEN OTOMATİK YENİLEME DEĞİL ───────────────────────────────────────
 *
 * `autoUpdate` + zorla `reload()` en kolay yol ve YANLIŞ: kullanıcı bir
 * gider tablosunda filtre kurmuş, sohbete soru yazmış olabilir. Altından
 * sayfayı yenilemek yaptığı işi çöpe atar. Karar kullanıcınındır; bizim
 * işimiz haber vermek — ve NEDEN yenilemesi gerektiğini söylemek.
 *
 * ⚠️ **BU BİLDİRİM 2026-09-18'E KADAR MUHTEMELEN HİÇ ÇIKMADI.**
 * `vite.config.js`te `skipWaiting: true` yazılıydı: yeni servis çalışanı
 * kurulur kurulmaz kendini etkinleştiriyor, `waiting` durumuna HİÇ girmiyor.
 * `useRegisterSW`in `onNeedRefresh`i ise yalnız `wb.addEventListener
 * ("waiting", …)` ile tetikleniyor (paketin kaynağında doğrulandı), yani
 * yukarıdaki gerekçenin kodda karşılığı yoktu. Bayrak `false`a çekildi.
 *
 * ─── PERİYODİK KONTROL (2026-09-18, istek üzerine) ───────────────────────
 *
 * ⚠️ **TARAYICI `sw.js`'E YALNIZ NAVİGASYONDA BAKAR.** Yani sayfayı açtığında
 * ya da yenilediğinde. Sabah açıp akşama kadar kapatmayan biri — ki
 * yukarıdaki 2026-08-29 vakası tam olarak budur — gün içindeki hiçbir
 * yayını öğrenemiyordu: bildirim çalışıyor ama onu GÖRMEK için uygulamayı
 * yeniden açmak gerekiyordu.
 *
 * Artık uygulama kendisi de soruyor: saatte bir, ve kullanıcı sekmeye geri
 * döndüğünde. `registration.update()` yalnızca `sw.js`'i tekrar indirir
 * (birkaç KB); bayt farkı yoksa hiçbir şey olmaz.
 *
 * ⚠️ **SEKMEYE DÖNÜŞ KISILIR** (`FOCUS_THROTTLE_MS`): Outlook ile tyroTrade
 * arasında gidip gelen biri dakikada onlarca kez sekme değiştirebiliyor ve
 * her dönüşte istek atmak, kazancı olmayan bir trafik olurdu.
 *
 * ⚠️ **ÇEVRİMDIŞIYKEN SORULMAZ.** `update()` orada zaten düşer; denemek
 * konsolu gereksiz hatayla doldurur. `online` olayı bağlandığı için ağ geri
 * gelince kontrol kendiliğinden yapılır.
 *
 * ⚠️ **KAYIT `onRegisteredSW`TEN ALINIR, EFEKTTE KURULMAZ.** `useRegisterSW`
 * seçenekleri İLK render'da `useState(() => registerSW(...))` ile yakalıyor
 * (paketin kaynağı), yani callback bir kez çağrılır ve sonraki render'lar
 * yeniden kayıt YAPMAZ. Zamanlayıcı ve dinleyiciler ayrı bir efektte
 * kurulur ki temizlenebilsinler.
 */
/**
 * ─── HAREKET DE YOKLAR (2026-09-23, istek üzerine) ─────────────────────
 *
 * *"Yeni sürüm kartı sadece login ekranında çıkıyor; uygulama içinde sayfalar
 * arasında dolaşırken ya da fare hareket ederken de çıksın."* İKİ ayrı sebep
 * vardı:
 *
 * ⚠️ **1. BİLEŞEN YALNIZ `/login` DALINDA MOUNT EDİLİYORDU** (`App.jsx`).
 * Uygulamanın kendi dalında hiç yoktu — yani giriş yapmış biri kartı ancak
 * çıkış yapıp login ekranına düşünce görebiliyordu. Artık üç dalda da var.
 *
 * ⚠️ **2. BU BİR SPA: SAYFALAR ARASI GEÇİŞ NAVİGASYON DEĞİL** ve tarayıcı
 * `sw.js`i yalnız gerçek navigasyonda yokluyor. Artık rota değişimi, fare
 * hareketi, tıklama ve tuş da yokluyor — `tyro`daki kartın (2026-09-20)
 * aynı kuralı.
 *
 * ⚠️ **FREN İKİ DAKİKA** (`ACTIVITY_COOLDOWN_MS`): fare hareketi saniyede
 * onlarca olay üretir; dinleyici yalnız bir zaman karşılaştırması yapıyor ve
 * ağa en fazla iki dakikada bir çıkılıyor ("çalışırken birkaç dakika içinde
 * öğren" ile "her hareketi ağa taşıma" arasındaki sınır).
 */
const PERIOD_MS = 60 * 60 * 1000 // hiç kıpırdamayan sekme için zemin yoklaması
const ACTIVITY_COOLDOWN_MS = 2 * 60 * 1000 // hareket/rota/sekmeye dönüş freni

/**
 * "Şimdi yenile"den sonra `controlling` olayını bekleme süresi; dolarsa
 * sayfayı biz yenileriz. `tyro`da sahada ölçülmüş kusur (2026-09-20, Edge:
 * *"yenileye bastım, yenilemedi gibi"*): bekleyen çalışan yoksa — başka bir
 * sekme yeni sürümü zaten etkinleştirmişse — ya da olay herhangi bir sebeple
 * gelmezse düğme HİÇBİR ŞEY yapmamış görünüyordu. Sağlıklı yolda olay
 * ~100 ms'de geliyor ve sayfa zaten gidiyor, yani bu süre yalnız arızada
 * görünür. Yedek yenileme de aynı işi görür: navigasyon ağdan okunuyor
 * (`navigateFallback` kapalı), gelen HTML bugünün HTML'i.
 */
const RELOAD_FALLBACK_MS = 3000
const SILENT_TAKEOVER_MS = 10_000 // sessiz devralmanın `controlling` olayını beklediği süre
// Sayfa zaten en yeni paketteyse çalışan sessizce devralır; bu süre içinde yenileme olmaz.
// Modül düzeyinde: yeniden bağlanan bileşenin eski Workbox örneği de dinlemeye devam ediyor
// ve kendi kopyasına baksaydı sayfayı yenilerdi. Bayrak değil süre: her `waiting` bir
// `controlling` dinleyicisi daha ekliyor, tek kullanımlık bayrağı ilki tüketirdi.
let silentUntil = 0

export function UpdatePrompt() {
  const { t } = useLocale()
  const location = useLocation()
  const [registration, setRegistration] = useState(null)
  // Son yoklamanın anı REF'te: hareket dinleyicisi ve rota efekti AYNI freni
  // paylaşıyor, ve bir durum değişkeni her fare hareketinde render demekti.
  const lastCheckRef = useRef(0)
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onNeedReload() {
      if (Date.now() > silentUntil) window.location.reload()
    },
    onRegisteredSW(_url, reg) {
      if (reg) setRegistration(reg)
    },
    onRegisterError(error) {
      // Servis çalışanı kaydı düşerse uygulama ÇALIŞMAYA DEVAM EDER; tek
      // kayıp çevrimdışı önbellek ve bu bildirim. Kullanıcıya söylenecek
      // bir şey yok — yapabileceği bir şey de yok.
      console.debug("[pwa] service worker registration failed:", error)
    },
  })

  useEffect(() => {
    if (!registration) return
    const check = (force = false) => {
      if (typeof navigator !== "undefined" && navigator.onLine === false) return
      const now = Date.now()
      if (!force && now - lastCheckRef.current < ACTIVITY_COOLDOWN_MS) return
      lastCheckRef.current = now
      // Düşerse SESSİZ: ağ hatası da, 404 da kullanıcının yapabileceği bir
      // şey değil ve bir sonraki tur zaten yeniden deneyecek.
      registration.update().catch(() => {})
    }
    // Dinleyiciler PASİF ve YAKALAMA fazında: hiçbir şeyi engellemiyor,
    // olayı durduran bir bileşen olsa bile bize ulaşıyor. `pointerdown`
    // (`click` değil): sürükleme ve uzun basma `click`e hiç dönüşmeyebilir.
    const opts = { capture: true, passive: true }
    const onActivity = () => check()
    const onVisible = () => {
      if (!document.hidden) check()
    }
    const onOnline = () => check(true)
    for (const ev of ["pointermove", "pointerdown", "keydown"]) {
      document.addEventListener(ev, onActivity, opts)
    }
    document.addEventListener("visibilitychange", onVisible)
    window.addEventListener("online", onOnline)
    const id = setInterval(() => check(true), PERIOD_MS)
    // Workbox ilk dış güncellemeden sonra `updatefound`u bırakıyor; sessiz devralmada sayfa
    // yenilenmediği için gün içindeki sonraki yayınları kayıttan kendimiz izleriz.
    const onFound = () => {
      const sw = registration.installing
      sw?.addEventListener("statechange", () => {
        if (sw.state === "installed" && registration.waiting === sw && navigator.serviceWorker.controller) {
          setNeedRefresh(true)
        }
      })
    }
    registration.addEventListener("updatefound", onFound)
    return () => {
      registration.removeEventListener("updatefound", onFound)
      for (const ev of ["pointermove", "pointerdown", "keydown"]) {
        document.removeEventListener(ev, onActivity, opts)
      }
      document.removeEventListener("visibilitychange", onVisible)
      window.removeEventListener("online", onOnline)
      clearInterval(id)
    }
  }, [registration, setNeedRefresh])

  // Rota değişimi ayrı bir efekt: bağımlılığı `location`, dinleyici kurmaya
  // gerek yok. Aynı frende buluşuyor.
  useEffect(() => {
    if (!registration || navigator.onLine === false) return
    const now = Date.now()
    if (now - lastCheckRef.current < ACTIVITY_COOLDOWN_MS) return
    lastCheckRef.current = now
    registration.update().catch(() => {})
  }, [registration, location.pathname])

  const apply = useCallback(() => {
    // `true`: bekleyen servis çalışanı devralır; sayfayı yenileyen şey ondan
    // SONRA gelen `controlling` olayı. Gelmezse yedek (bkz. RELOAD_FALLBACK_MS).
    updateServiceWorker(true)
    window.setTimeout(() => window.location.reload(), RELOAD_FALLBACK_MS)
  }, [updateServiceWorker])

  useEffect(() => {
    if (!needRefresh) return undefined
    let cancelled = false
    const showCard = () => toast.custom(
      (id) => (
        <UpdateToast
          title={t("update.title")}
          body={t("update.body")}
          note={t("update.note")}
          actionLabel={t("update.action")}
          laterLabel={t("update.later")}
          onUpdate={apply}
          onDismiss={() => {
            toast.dismiss(id)
            // Bayrak da düşer: aksi hâlde dil değişimi gibi herhangi bir
            // yeniden çizim kartı geri getirirdi — kullanıcı "sonra" dedi.
            // Bir sonraki kontrol turu yeni bir sürüm bulursa kart yine
            // çıkar, çünkü `onNeedRefresh` yeniden tetiklenir.
            setNeedRefresh(false)
          }}
        />
      ),
      {
        id: "app-update",
        unstyled: true,
        position: "bottom-right",
        // ⚠️ KENDİLİĞİNDEN KAPANMAZ. Kaçırılan bir güncelleme bildirimi,
        // hiç gösterilmemiş bildirimle aynı şey. Çıkışı "Sonra" düğmesi
        // veriyor — ikisi de bilinçli bir karar.
        duration: Infinity,
      },
    )
    pageIsLatest().then((latest) => {
      if (cancelled) return
      if (latest) {
        silentUntil = Date.now() + SILENT_TAKEOVER_MS
        setNeedRefresh(false)
        updateServiceWorker(true)
        return
      }
      showCard()
    })
    return () => {
      cancelled = true
    }
  }, [needRefresh, setNeedRefresh, updateServiceWorker, apply, t])

  return null
}
