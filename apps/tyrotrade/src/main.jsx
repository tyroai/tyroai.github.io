import { installGlobalErrorReporting } from "@/lib/errorReport"

// index.html'deki AÇILIŞ BEKÇİSİ için: giriş modülünün gövdesi çalıştı,
// yani bağımlılık grafiği eksiksiz indi. ESM'de importlar hoist edildiği
// için bu satıra gelinmesi ZATEN o kanıttır. Bekçi bunu görmezse (8 sn)
// önbelleği temizleyip bir kez yeniler — sahada ölçülen beyaz ekranın
// tam olarak bu durumu vardı.
if (typeof window !== "undefined") window.__TYRO_BOOT__ = 1

// Hata toplama HER ŞEYDEN önce kurulur: açılış zincirinin kendisi de
// (MSAL init, sessiz SSO, hidratlama) hata atabilir ve tam da o hatalar
// en görünmez olanlardı.
installGlobalErrorReporting()

// Örnek veri modu ve kayıt: MSAL ve fetch, uygulama onları kullanmadan ÖNCE yamalanır.
import "@/lib/fixtures/boot"

import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { MotionConfig } from "motion/react"
import { loadDictionary } from "@/data/dictionaries"
import { readInitialLocales } from "@/providers/LocaleProvider"
import { BrowserRouter } from "react-router-dom"
import { MsalProvider } from "@azure/msal-react"
import "@fontsource/kanit/700.css"
import "./index.css"
// Yeni paletler index.css'ten ayrı dosyada; eşit özgüllükte sıra belirleyici, o yüzden ondan sonra.
import "./styles/palettes-extra.css"
// Açılan yüzeylerin köşe, gölge ve hareketi (`components` katmanı); katman sırası index.css'te kuruluyor.
import "./styles/surfaces.css"
import "./styles/touch.css"
import "./styles/phone-pages.css"
import "./lib/inputModality"
// generative-loaders ships its own stylesheet; the package renders nothing
// without it. After index.css so our tokens win any collision.
import "generative-loaders/styles.css"
import App from "./App.jsx"
import { msalInstance, ensureMsalInitialized, isMsalConfigured, loginRequest } from "@/lib/msal"
import { applyDefaultsMigration } from "@/lib/defaultsMigration"
import { shouldAttemptSilentSso, attemptSilentSso, isExpectedSilentError } from "@/lib/silentSso"
import { isSessionAlive, clearLocalSession, reenterAfterLateVerdict } from "@/lib/sessionExpiry"
import { isMsalOwnedWindow, runMsalRedirectBridge } from "@/lib/msalRedirectBridge"
import { onNotificationAction } from "@/lib/notify/browserNotify"
import { requestOpenChat } from "@/lib/chatBus"
// Kurulum isteği açılışta bir kez gelir: erken yakalansın (menü sonra açılsa da).
import "@/lib/pwaInstall"
import { ThemeProvider } from "@/providers/ThemeProvider"
import { LocaleProvider } from "@/providers/LocaleProvider"
import { PaletteProvider } from "@/providers/PaletteProvider"
import { ConfigProvider } from "@/providers/ConfigProvider"
import { TooltipProvider } from "@/components/ui/tooltip"

/**
 * Freight aynasını (IndexedDB) OKUYAN rotalar. Yalnızca bunlarda ilk boyama
 * hidratlamayı bekler; ötekilerde beklemek boş ekranı uzatmaktan ibaretti.
 * `/fixed-costs` bilinçli olarak listede DEĞİL: o sayfanın önbelleği bellekte.
 */
const MIRROR_ROUTES = ["/vessels", "/em-overview", "/data"]

/**
 * Deploy, çalışan sayfanın altındaki parçaları siler.
 *
 * Rota parçalarının adı hash'lidir, yani her yayında yenisi doğar ve eskisi
 * origin'den kalkar. Gün boyu açık duran bir sekme (bu uygulama tam olarak
 * öyle kullanılıyor) yayından SONRA ilk kez Sefer Takibi'ne tıkladığında artık
 * var olmayan bir adrese gider: `import()` 404 alır, React kökü söker ve
 * kullanıcı beyaz ekranla kalır — elle yenileyene kadar. Vite bu durumu
 * `vite:preloadError` ile duyuruyor; tek yapılması gereken bir kez yenilemek,
 * çünkü yeni index.html yeni adresleri taşıyor.
 *
 * Zaman damgalı koruma DÖNGÜYÜ keser: gerçekten kırık bir yayında sayfa
 * saniyede bir yenilenip duracağına bir kez dener ve hatayı olduğu gibi
 * bırakır.
 */
const RELOAD_KEY = "tyrotrade-chunk-reload"
const RELOAD_COOLDOWN_MS = 10_000

window.addEventListener("vite:preloadError", (event) => {
  event.preventDefault()
  // MSAL'ın gizli yenileme iframe'inde ve popup'ında ASLA yenileme yapmayız:
  // o pencere açanın beklediği auth yanıtını taşıyor ve onu yeniden yüklemek
  // belirteç yenilemesini kırar. Orada React de çalışmıyor (bkz.
  // `isMsalOwnedWindow`).
  if (isMsalOwnedWindow()) return
  try {
    const last = Number(sessionStorage.getItem(RELOAD_KEY) || 0)
    if (Date.now() - last < RELOAD_COOLDOWN_MS) return
    sessionStorage.setItem(RELOAD_KEY, String(Date.now()))
  } catch {
    // Depolama yoksa yenilemeyi HİÇ yapmayız. Denemek, tek seferliği
    // garanti edecek işareti yazamadan yenilemek olurdu: parça gerçekten
    // yoksa sayfa kendini durmadan yeniler ve kullanıcı hiçbir şey
    // yapamaz. Bir kez kırık bir rota, sürekli yenilenen bir sekmeden
    // iyidir — kullanıcı elle yenileyebilir.
    return
  }
  window.location.reload()
})


// BASE_URL is "/" everywhere now that the SPA is served from the custom
// domain tyrotrade.tyrotech.business root (the CNAME file in public/ binds Pages to
// the custom domain). Kept as-is via env in case base ever changes again.
const basename = import.meta.env.BASE_URL.replace(/\/$/, "") || "/"

// MSAL'ın gizli yenileme iframe'i ya da popup'ı: uygulama açılmaz, cevap açan
// pencereye köprüyle iletilir (bkz. lib/msalRedirectBridge.js). Burada
// `handleRedirectPromise` ÇAĞRILMAZ: depo localStorage'ı açan pencereyle
// paylaşıyor ve o çağrı, açan pencerenin beklediği cevabı tüketirdi.
if (isMsalOwnedWindow()) {
  void runMsalRedirectBridge()
} else {
  // MSAL redirect flow: initialize, then process any auth response the redirect
  // landed us with (clears the URL hash + sets the active account) BEFORE React
  // mounts. App's auth gate then sees the authenticated state on first render.
  // BEFORE anything reads localStorage: one-time wipe of stale persisted
  // defaults (old locale/palette) so the 2026-08 default change actually
  // reaches browsers that visited earlier. See the module for the rationale.
  applyDefaultsMigration()

  // Answer-notification buttons. A service-worker notification has no default
  // click behaviour: notify-sw.js focuses this tab and posts the chosen action
  // here, and this turns it into the same in-app "open the chat" signal the
  // toast uses. Registered at boot, outside React, so it works whatever screen
  // happens to be mounted when the click arrives.
  onNotificationAction((action) => requestOpenChat({ focusComposer: action === "reply" }))

  // bfcache: the document that starts the silent-SSO hop never rendered
  // (#root empty) yet stays in session history. The Back button can restore
  // it as-is — module scripts do NOT re-run on a bfcache restore — leaving a
  // permanent white page. Reload to re-boot; the per-tab attempt flag in
  // sessionStorage guarantees the reload cannot re-trigger the hop.
  window.addEventListener("pageshow", (e) => {
    if (e.persisted && !document.getElementById("root")?.hasChildNodes()) {
      window.location.reload()
    }
  })

  // SEÇİLİ DİLİN SÖZLÜĞÜ — mount'tan ÖNCE.
  //
  // Dört sözlük giriş paketinde ~97 KB gz tutuyordu ve üçü kullanıcının
  // seçmediği dillerdi; artık yalnız İngilizce paketle geliyor, ötekiler
  // ayrı parça (bkz. data/dictionaries.js). Seçili dil beklenmezse Türkçe
  // kullanıcı ilk boyamada İngilizce görür ve ekran bir kare sonra dönerdi —
  // kazanılan kilobaytların bedeli her açılışta bir dil sıçraması olurdu.
  //
  // ⚠️ Söz BURADA başlatılır, `renderApp` içinde beklenir: indirme MSAL
  // turuyla ve ayna hidratlamasıyla PARALEL akar, yani ilk boyamaya
  // eklediği süre pratikte sıfır. İngilizce seçiliyse zaten hiç ağ turu yok.
  const dictionaryReady = Promise.all(readInitialLocales().map(loadDictionary))

  let rendered = false
  async function renderApp() {
    if (rendered) return // a throw after render must not createRoot twice
    rendered = true
    // Düşerse İngilizceye dönüyor ve fırlatmıyor (bkz. loadDictionary), yani
    // bu bekleme uygulamayı açılmaz yapamaz.
    await dictionaryReady
    createRoot(document.getElementById("root")).render(
      <StrictMode>
        <BrowserRouter basename={basename}>
          <MsalProvider instance={msalInstance}>
            <ThemeProvider>
              <PaletteProvider>
                <LocaleProvider>
                  <ConfigProvider>
                    <TooltipProvider delayDuration={150}>
                      {/* JS'le sürülen hareket (motion) de "hareketi azalt" tercihine uyar; CSS kuralı ona ulaşmıyor. */}
                      <MotionConfig reducedMotion="user">
                        <App />
                      </MotionConfig>
                    </TooltipProvider>
                  </ConfigProvider>
                </LocaleProvider>
              </PaletteProvider>
            </ThemeProvider>
          </MsalProvider>
        </BrowserRouter>
      </StrictMode>,
    )
    // Bekçiyi susturur ve sekmenin onarım işaretini bırakır: sonraki
    // bağımsız bir arıza da bir kez kendini onarabilsin. Döngü imkânsız —
    // işaretin silinmesi için araya BAŞARILI bir açılış girmek zorunda.
    window.__tyroBootOk?.()
  }

  // Promise.resolve().then(...) converts a SYNCHRONOUS throw from
  // ensureMsalInitialized (config regression, MSAL validating eagerly) into a
  // rejection the .catch below already handles — a bare call would escape the
  // chain and leave a blank page with renderApp never reached.
  // Set when handleRedirectPromise hands back a fresh account, so the session
  // probe below can skip a token it just watched arrive.
  let justRedirected = false

  Promise.resolve()
    .then(() => ensureMsalInitialized())
    .then(() => msalInstance.handleRedirectPromise())
    .then(async (result) => {
      // The freight pages (Vessel Ops / E.M Overview / Data Management) read
      // their Dataverse entities out of an IndexedDB-backed mirror. Hydrating
      // it BEFORE first paint keeps them from flashing their "no data yet"
      // empty state on every reload. Raced against a 2s cap so a slow or
      // blocked IndexedDB can never hold the whole app hostage — the pages
      // re-render when it lands either way.
      // …ama bunu YALNIZCA aynayı okuyan sayfalar için bekleriz. Beş rota
      // (dashboard, chat, settings, help, login) aynaya hiç dokunmuyor ve
      // orada bu bekleme, boş beyaz ekrana eklenen 2 saniyeden başka bir şey
      // değildi. Hidratlama her hâlükârda başlatılır; sayfalar zaten
      // CACHE_UPDATED_EVENT ile geldiğinde yeniden çiziliyor.
      const hydration = import("@/freight/lib/storage/entityCache")
        .then(async (m) => {
          // Veri, token'ı alan hesabın (acquireToken.ts ile aynı sıra);
          // başka hesabın bıraktığı ayna yüklenmez, silinir.
          const account = msalInstance.getActiveAccount() ?? msalInstance.getAllAccounts()[0]
          await m.hydrateEntityCache(account?.homeAccountId ?? null)
          // Kurlar da aynı depoda yaşıyor. Hidratlamadan SONRA okunur
          // (öncesinde girdi henüz bellekte değil) ve ilk çizimden ÖNCE
          // yerine konur: bir sayfa yanlış kurla çizilip sonra düzelirse
          // kullanıcı iki farklı rakam görür.
          const [{ readCache }, { setLiveFxRates, FX_CACHE_KEY }] = await Promise.all([
            import("@/freight/lib/storage/entityCache"),
            import("@/freight/lib/finance/fxRates"),
          ])
          const cached = readCache(FX_CACHE_KEY)?.value?.[0]
          if (cached) {
            setLiveFxRates(cached)
            return
          }
          // Önbellekte kur YOKSA burada çekilir; ayna yenilemesi
          // beklenmez. Sebebi ölçüldü: tam yenileme dakikalar sürüyor ve
          // kullanıcı ona elle basana kadar sayfalar sessizce eski aylık
          // tabloya düşüyordu — yani düzeltme yayına çıkmış ama ekranda
          // görünmüyordu. Kurlar beş küçük sorgu, ayna verisiyle hiç
          // ilgisi yok, kendi başına gelebilir.
          //
          // await EDİLMEZ: ilk çizimi beş ağ turu kadar geciktirmek,
          // yanlış kurla çizip düzeltmekten kötü. `writeCache` zaten
          // CACHE_UPDATED_EVENT yayıyor ve sayfalar onu dinliyor, yani
          // kurlar gelince kendiliğinden yeniden hesaplanıyorlar.
          void (async () => {
            try {
              const [{ fetchLiveFxRates }, { writeCache }] = await Promise.all([
                import("@/freight/lib/finance/fetchFxRates"),
                import("@/freight/lib/storage/entityCache"),
              ])
              const rates = await fetchLiveFxRates()
              if (Object.keys(rates).length === 0) return
              setLiveFxRates(rates)
              writeCache(FX_CACHE_KEY, {
                fetchedAt: new Date().toISOString(),
                value: [rates],
              })
            } catch {
              // Ağ yok ya da yetki yok — aylık yedek tablo devrede kalır.
            }
          })()
        })
        .catch(() => {
          // cache unavailable — the pages fall back to their empty state,
          // and FX falls back to the hardcoded monthly table
        })
      // Yol, uygulamanın KENDİ tabanına göre okunur: `base` bugün "/" ama
      // bir alt dizine taşınırsa ham `pathname` karşılaştırması sessizce
      // eşleşmeyi bırakır ve freight sayfaları boş açılmaya döner.
      const base = import.meta.env.BASE_URL || "/"
      const route = window.location.pathname.startsWith(base)
        ? window.location.pathname.slice(base.length - 1)
        : window.location.pathname
      if (MIRROR_ROUTES.some((r) => route === r || route.startsWith(`${r}/`))) {
        await Promise.race([hydration, new Promise((resolve) => setTimeout(resolve, 2000))])
      }
      if (result?.account) {
        justRedirected = true
        msalInstance.setActiveAccount(result.account)
        // Redirect URI is root; route the freshly-authed user straight to
        // /dashboard so the auth gate doesn't flash /login while React's
        // useIsAuthenticated catches up after the redirect callback.
        window.history.replaceState(null, "", import.meta.env.BASE_URL + "dashboard")
      }
      return null
    })
    .catch((err) => {
      // A rejected redirect is the NORMAL return path of a failed silent SSO
      // attempt (login_required & friends) — log quietly and fall through to
      // the login screen. Anything else (user backed out of an Entra prompt →
      // access_denied, config errors, …) is worth a warn. Either way the error
      // is passed down so the SSO decision can see it — never chain a silent
      // attempt onto a boot that already returned an auth error.
      const log = isExpectedSilentError(err) ? "info" : "warn"
      console[log]("[MSAL] redirect returned an error:", err?.errorCode || err?.message || err)
      // Always truthy — a falsy rejection value (throw undefined somewhere)
      // must still block the silent attempt in shouldAttemptSilentSso.
      return err || new Error("redirect failed with no error object")
    })
    .then(async (redirectError) => {
      // An account in MSAL's cache is not a working session. Its refresh token
      // can be dead — expired, revoked, a changed password — and the app would
      // still boot "signed in", then fail in pieces: the restricted agent shows
      // as locked, the composer cannot send, and Copilot Studio throws a popup
      // at whoever tries. Nobody reads that as "my token expired".
      //
      // So the question is asked once, here, before React mounts. If the token
      // is dead the local session is dropped, which is exactly what makes the
      // next line do the right thing: with no account left, the silent-SSO
      // decision flips from "already signed in, skip" to "try prompt=none".
      // The Entra session usually outlives our refresh token, so most people
      // land back in their dashboard having typed nothing; when it doesn't,
      // they get the login screen instead of a half-broken app.
      //
      // Skipped right after a redirect: that account's token is seconds old,
      // and probing it would only cost a round trip.
      // Bu soru İLK BOYAMAYI bekletiyor, o yüzden burada — ve yalnızca
      // burada — süresi sınırlıdır. `acquireTokenSilent` bir ağ turudur;
      // takılmış kurumsal bir ağda cevap hiç gelmeyebilir ve kullanıcı
      // bomboş beyaz ekranda kalır, üst sınırı olmadan. 1,5 saniye
      // fazlasıyla cömert (Türkiye'den tipik tur 250-800 ms) ve süre
      // dolarsa cevap "yaşıyor" olur — fonksiyonun zaten yazılı kuralı
      // budur: şüphede kalırsa YAŞIYOR der, çünkü yanlış "öldü" kararı
      // kullanıcıyı işinin ortasında dışarı atar.
      //
      // Süre dolunca karar ERTELENİR, bırakılmaz: ölü bir yenileme belirteci
      // gizli iframe turuna düşüyor ve o tur 1,5 sn'yi aşabiliyor. Cevap
      // sonradan "ölü" gelirse oturum o an yenilenir (`reenterAfterLateVerdict`),
      // yoksa uygulama ölü belirteçle açık kalır ve ilk ekranda takılır.
      const LATE = "late"
      const probe = isMsalConfigured && !justRedirected ? isSessionAlive(msalInstance) : null
      const sessionAlive = probe
        ? await Promise.race([
            probe,
            new Promise((resolve) => setTimeout(() => resolve(LATE), 1500)),
          ])
        : true
      if (sessionAlive === LATE) {
        probe
          .then((alive) => (alive ? false : reenterAfterLateVerdict(msalInstance)))
          .catch(() => {})
      } else if (!sessionAlive) {
        await clearLocalSession(msalInstance)
      }
      // Silent SSO (prompt=none, full-page redirect — see src/lib/silentSso.js
      // for why not ssoSilent and for every guard). Decided BEFORE React mounts:
      // on attempt the page navigates away without ever rendering, so the login
      // screen cannot flash; on success the next boot lands authenticated.
      if (isMsalConfigured && shouldAttemptSilentSso({ msalInstance, redirectError })) {
        const navigating = await attemptSilentSso(msalInstance, loginRequest)
        if (navigating) return
      }
      renderApp()
    })
    // Terminal backstop, restoring the old .finally(render) guarantee: no
    // matter what threw above, the user gets the app instead of a white page.
    .catch((err) => {
      console.warn("[boot] unexpected failure:", err?.message || err)
      renderApp()
    })
}
