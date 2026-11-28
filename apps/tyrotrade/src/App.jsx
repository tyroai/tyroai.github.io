import { lazy, Suspense, useEffect, useState } from "react"
import { Routes, Route, Navigate, useLocation, useNavigate, useSearchParams } from "react-router-dom"
import { onOpenChat, requestFocusComposer } from "@/lib/chatBus"
import { surfaceAgentFor } from "@/lib/surfaceAgent"
import { useIsAuthenticated, useMsal } from "@azure/msal-react"
import { InteractionStatus } from "@azure/msal-browser"
import { isMsalConfigured, MOCK_LOGGED_IN_KEY } from "@/lib/msal"
import { Toaster } from "@/components/ui/sonner"
import { DashboardLayout } from "@/components/layout/DashboardLayout"
import { AppErrorBoundary } from "@/components/common/AppErrorBoundary"

// ⚠️ TEMBEL: `virtual:pwa-register/react` workbox-window'u yanında
// getiriyor ve o giriş paketine giriyordu. Güncelleme bildirimi ilk
// boyamada gereken bir şey değil — servis çalışanı kaydı birkaç yüz
// milisaniye sonra yapılsa hiçbir şey kaybolmuyor, bütçeden ~3 KB gz
// kazanılıyor. `Suspense fallback={null}`: bileşen zaten `null` döndürüyor,
// yükleninceye kadar çizilecek bir şey yok.
/* ⚠️ TEMBEL. Yardım sayfası uygulamadaki SON statik import'tu ve arama
   süzgeciyle birlikte giriş paketini bütçenin üstüne çıkardı (513/510 KB
   gz, ölçüldü). Sayfa yalnız footer'daki bağlantıdan açılıyor; ilk
   boyamada gereken hiçbir şeyi yok. */
const HelpPage = lazy(() =>
  import("@/components/help/HelpPage").then((m) => ({ default: m.HelpPage })),
)
// Tanıtım sayfaları (Hakkımızda · Ekibimiz) TEMBEL: girişten açılır, yalnız açana iner.
const AboutPage = lazy(() =>
  import("@/components/about/AboutPage").then((m) => ({ default: m.AboutPage })),
)
const TeamPage = lazy(() =>
  import("@/components/team/TeamPage").then((m) => ({ default: m.TeamPage })),
)
const UpdatePrompt = lazy(() =>
  import("@/components/common/UpdatePrompt").then((m) => ({ default: m.UpdatePrompt })),
)
// Oturum süresi dolunca çıkan kart — yalnız giriş yapmış kabukta (bkz.
// SessionWatch.jsx). Tembel: kabuk ilk boyamada çiziliyor ve kartın maskotu
// kendi parçasında.
const SessionWatch = lazy(() => import("@/components/common/SessionWatch"))

// tyroCbot bölümü tek tembel parça: Trade kullanıcısının paketine hiçbir şey eklemez.
const CbotRoutes = lazy(() => import("@/cbot/CbotRoutes").then((m) => ({ default: m.CbotRoutes })))

// E.M Bakış ve Sefer Takibi: profildeki seçime göre yeni ya da eski tasarım. Tembel: harita, grafik ve
// tasarım seçimi giriş paketine binmez.
const TradeOverviewRoute = lazy(() =>
  import("@/nonagro/pages/TradeDesignRoutes").then((m) => ({ default: m.TradeOverviewRoute })),
)
const TradeVesselsRoute = lazy(() =>
  import("@/nonagro/pages/TradeDesignRoutes").then((m) => ({ default: m.TradeVesselsRoute })),
)
const DataManagementPage = lazy(() =>
  import("@/freight/pages/DataManagementPage").then((m) => ({ default: m.DataManagementPage })),
)
const FixedCostsPage = lazy(() =>
  import("@/freight/pages/FixedCostsPage").then((m) => ({ default: m.FixedCostsPage })),
)

// "Profilim" de tembel: kullanıcı menüsünden bir tıklamayla açılıyor ve
// giriş paketinde durması, hiç açmayan herkese kimlik kartı + palet
// izgarası + bildirim teşhisi taşımak olurdu. (Aynı gerekçeyle önceki
// "Yetkilerim" DİYALOGU da tembeldi; o diyalog artık yok, içeriği bu
// sayfanın bir sekmesi.)
const ProfilePage = lazy(() =>
  import("@/components/profile/ProfilePage").then((m) => ({ default: m.ProfilePage })),
)

// Yenilikler aynı gerekçeyle tembel: kullanıcı menüsünden açılıyor ve
// changelog metinleri (TR + EN) hiç açmayan herkese inmemeli.
// Bildirimler de tembel: sayfa kullanıcı menüsünden açılıyor ve uyarı
// metinleri hiç açmayan herkese inmemeli.
const AlertsPage = lazy(() =>
  import("@/components/alerts/AlertsPage").then((m) => ({ default: m.AlertsPage })),
)

// Sohbet ilk paketten ayrı: yalnız sohbet ekranı ya da paneli ilk açıldığında iner (sohbet ve
// markdown hattı ~80 KB gz idi; açmayan kullanıcı hiç indirmez).
const ChatScreen = lazy(() => import("@/components/chat/ChatScreen").then((m) => ({ default: m.ChatScreen })))
const WhatsNewPage = lazy(() =>
  import("@/components/changelog/WhatsNewPage").then((m) => ({ default: m.WhatsNewPage })),
)


import { AppLauncher } from "@/components/dashboard/AppLauncher"
import { NotFound } from "@/components/common/NotFound"

import { LoginPage } from "@/components/auth/LoginPage"
import { ABOUT_PATH, isPublicPage, publicPagePath } from "@/lib/publicPages"
import { RequirePermission } from "@/components/auth/RequirePermission"
import { GuardedDefinitions, GuardedSecurity } from "@/components/auth/AdminRoutes"
import { PageFallback } from "@/components/common/PageFallback"
import { NotAuthorizedApp } from "@/components/auth/NotAuthorizedApp"
import { PERMISSIONS, can, canEnterApp } from "@/access"
import { CBOT_HOME, CBOT_PAGES, isCbotPath } from "@/cbot/routes"
import { energyRoutes } from "@/nonagro/energyRoutes"
import { NONAGRO_PAGES } from "@/nonagro/routes"
import { homePathFor } from "@/lib/landing"
import { LandingGate } from "@/components/auth/LandingGate"
import { useActiveApp } from "@/cbot/useActiveApp"
import { useAccess, useAccessStatus, useDefinitionsStatus } from "@/hooks/useAccess"
import BootScreen from "@/components/layout/BootScreen"
import { useLocale } from "@/hooks/useLocale"

// MOCK_LOGGED_IN_KEY (from @/lib/msal) is the sessionStorage flag used only when MSAL
// isn't configured (no VITE_MSAL_CLIENT_ID), so login is required every browser session.
function readMockLoggedIn() {
  if (typeof window === "undefined") return false
  return window.sessionStorage.getItem(MOCK_LOGGED_IN_KEY) === "1"
}

const PATH_TO_ID = {
  "/dashboard": "dashboard",
  "/chat": "chat",
  "/profile": "profile",
  "/whats-new": "whats-new",
  "/notifications": "notifications",
  "/help": "help",
  "/security": "security",
  "/definitions": "definitions",
  "/vessels": "vessels",
  "/em-overview": "em-overview",
  "/data": "data",
  "/fixed-costs": "fixed-costs",
  ...Object.fromEntries(CBOT_PAGES.map((p) => [p.path, p.id])),
  ...Object.fromEntries(NONAGRO_PAGES.map((p) => [p.path, p.id])),
}

const ID_TO_PATH = {
  dashboard: "/dashboard",
  chat: "/chat",
  profile: "/profile",
  "whats-new": "/whats-new",
  notifications: "/notifications",
  help: "/help",
  security: "/security",
  definitions: "/definitions",
  vessels: "/vessels",
  "em-overview": "/em-overview",
  data: "/data",
  "fixed-costs": "/fixed-costs",
  ...Object.fromEntries(CBOT_PAGES.map((p) => [p.id, p.path])),
  ...Object.fromEntries(NONAGRO_PAGES.map((p) => [p.id, p.path])),
}

/**
 * Routes whose sub-paths still belong to the same nav entry — Vessel Ops
 * deep-links to /vessels/:projectNo, and an exact PATH_TO_ID lookup would
 * drop the sidebar highlight the moment a project is selected.
 */
const PATH_PREFIX_TO_ID = [
  ["/vessels", "vessels"],
  ["/cbot/products", "cbot-products"],
]

function resolveActiveId(pathname) {
  const exact = PATH_TO_ID[pathname]
  if (exact) return exact
  const prefixed = PATH_PREFIX_TO_ID.find(([prefix]) => pathname.startsWith(`${prefix}/`))
  return prefixed ? prefixed[1] : "dashboard"
}


/**
 * İzin kapısı + kod bölme, bu sırayla.
 *
 * `RequirePermission` DIŞTA: yetkisiz kullanıcıda Suspense alt ağacı hiç
 * render edilmez, dolayısıyla `lazy()` chunk'ı indirilmez de. Ters sıralama
 * (Suspense dışta) yetkisi olmayan herkese maplibre/turf taşıyan paketi
 * indirtirdi — hem boşuna, hem de sayfanın var olduğunun gereksiz ifşası.
 *
 * `pageLabel` sidebar ile AYNI metin anahtarından gelir: kullanıcı hangi
 * kapının kapalı olduğunu, menüde okuduğu adla okur.
 */


function Guarded({ permission, labelKey, children }) {
  const { t } = useLocale()
  return (
    <RequirePermission permission={permission} pageLabel={t(labelKey)}>
      <Suspense fallback={<PageFallback />}>{children}</Suspense>
    </RequirePermission>
  )
}

/**
 * Keeps ONE ChatScreen alive for the whole session instead of mounting it as
 * the /chat route element.
 *
 * An agent answer streams over an SSE connection owned by ChatScreen. As a
 * route element it was unmounted the moment the user navigated to the
 * dashboard — killing the reply they were waiting on and leaving a bubble
 * that says "yazıyor" forever when they came back. Since the whole point is
 * "ask, go do something else, get told when it's ready", the chat has to
 * outlive navigation.
 *
 * So it renders here, as a sibling of <Routes>, and only its VISIBILITY
 * changes with the route: `display: contents` while on /chat (transparent to
 * layout, so ChatScreen stays a direct flex child of <main> exactly as
 * before), `display: none` elsewhere. The /chat route element renders null.
 *
 * Two details that matter:
 *   • Lazy first mount — mounting at boot would open a Copilot conversation
 *     for every user who never opens the chat.
 *   • The `?reset=` / `?agent=` params are latched only while on /chat.
 *     Reading them live would remount the chat (new key) the instant the
 *     user navigated away and the query string disappeared — exactly the
 *     unmount this component exists to prevent.
 */
function PersistentChat({ isChat, visible, surfaceAgent }) {
  const [params] = useSearchParams()
  // null when absent — the DISTINCTION matters, see below.
  const resetParam = params.get("reset")
  const agentParam = params.get("agent")

  // Latched during render (React's "adjust state when props change" pattern)
  // rather than in an effect: an effect would commit one frame with the old
  // key and then remount, and it trips the cascading-render lint rule.
  //
  // A new key is taken ONLY when a `reset` param is actually present. That is
  // what separates "start a new chat" (the sidebar's Yeni sohbet / an agent
  // card, both of which navigate with ?reset=<ts>) from "go back to the chat"
  // (the sidebar's Chat item, which navigates to a bare /chat). Keying off
  // the bare URL would wipe the running conversation on every return trip —
  // the exact opposite of what this component is for.
  const [latched, setLatched] = useState(() => ({
    mounted: visible,
    key: resetParam ?? "0",
    agent: agentParam,
  }))
  const wantsNewChat =
    resetParam !== null && (resetParam !== latched.key || agentParam !== latched.agent)
  // Mounting is driven by visibility so opening the dock brings the chat up
  // too; the reset/agent latch stays route-only, since a dock open has no
  // params to read and must never wipe a running conversation.
  if ((visible && !latched.mounted) || (isChat && wantsNewChat)) {
    setLatched({
      mounted: true,
      key: wantsNewChat ? resetParam : latched.key,
      agent: wantsNewChat ? agentParam : latched.agent,
    })
  }

  if (!latched.mounted) return null

  // No wrapper: ChatDock owns the container now, and an extra div between
  // it and ChatScreen would break the flex chain the chat scroller depends on.
  return (
    <Suspense fallback={<PageFallback />}>
    <ChatScreen
      key={latched.key}
      initialAgent={latched.agent}
      surfaceAgent={surfaceAgent}
      onScreen={visible}
      // Dock mu sayfa mı: öneri kartları dock'ta KAPALI başlar (yer
      // besteciye ait). `isChat` zaten bu ayrımı taşıyor.
      inDock={!isChat}
    />
    </Suspense>
  )
}

function App() {
  const navigate = useNavigate()
  const location = useLocation()
  const { instance, inProgress } = useMsal()
  const isMsalAuthenticated = useIsAuthenticated()
  const access = useAccess()
  const accessStatus = useAccessStatus()
  const definitionsStatus = useDefinitionsStatus()
  // CBOT ve tyroEnergy kabuğu yalnız yetkiliye: yetkisiz kullanıcı o adreslerde Trade kabuğunda
  // "yetki yok" sayfasını görür.
  const activeApp = useActiveApp(location.pathname)
  const appAllowed = {
    cbot: can(access, PERMISSIONS.CBOT_VIEW),
    nonagro: can(access, PERMISSIONS.NONAGRO_VIEW),
  }
  const app = appAllowed[activeApp] ? activeApp : "trade"

  // While MSAL is starting up or processing a redirect callback, don't make
  // auth-gate decisions yet — useIsAuthenticated can briefly return false
  // before the active-account event propagates after handleRedirectPromise.
  const msalSettling = isMsalConfigured && inProgress !== InteractionStatus.None

  // Authoritative auth check: useIsAuthenticated for reactivity + direct
  // getActiveAccount() to cover the first render after redirect (the hook
  // sometimes lags by a tick on initial mount).
  const isAuthenticated = isMsalConfigured
    ? isMsalAuthenticated || !!instance.getActiveAccount()
    : readMockLoggedIn()

  const activeId = resolveActiveId(location.pathname)
  const isChat = location.pathname === "/chat"
  const [dockOpen, setDockOpen] = useState(false)
  // page beats dock: on /chat the conversation IS the page, so a dock would
  // be a second copy of the same thing.
  const chatMode = isChat ? "page" : dockOpen && app !== "cbot" ? "dock" : "hidden"

  // "Take me back to the conversation" — an answer notification, its in-app
  // toast, or a project's quick-ask. It opens the DOCK rather than navigating:
  // whoever asked about a voyage was looking at that voyage, and taking the
  // page away to answer is what this whole surface exists to stop. Already on
  // /chat, there is nothing to do.
  useEffect(() => {
    return onOpenChat(() => {
      if (location.pathname === "/chat") return
      // CBOT'ta sohbet paneli yok: yanıt bildirimi sohbet sayfasına götürür.
      if (isCbotPath(location.pathname)) navigate("/chat")
      else setDockOpen(true)
    })
  }, [location.pathname, navigate])

  // PWA kısayolu: simge menüsündeki "Yeni sohbet" `/chat?new=1` açar.
  //
  // Kısayolun adresi manifest'te SABİT olmak zorunda, oysa yeni sohbet
  // `?reset=<zaman>` istiyor (aynı değer geldiğinde konuşma sıfırlanmaz —
  // bkz. PersistentChat). Bu yüzden `new=1` bir TETİK gibi ele alınıyor:
  // görüldüğü anda taze bir reset damgasıyla değiştiriliyor ve odak
  // besteciye gidiyor. Uygulama zaten açıkken kısayola basmak da bu sayede
  // çalışıyor; aksi halde adres değişmediği için hiçbir şey olmuyordu.
  useEffect(() => {
    if (location.pathname !== "/chat") return
    if (!new URLSearchParams(location.search).get("new")) return
    navigate(`/chat?reset=${Date.now()}`, { replace: true })
    requestFocusComposer()
  }, [location.pathname, location.search, navigate])

  function handleActiveIdChange(id) {
    const path = ID_TO_PATH[id] ?? "/dashboard"
    navigate(path)
  }

  function handleNewChat() {
    navigate(`/chat?reset=${Date.now()}`)
  }

  function handleOpenChatWithAgent(agentId) {
    navigate(`/chat?agent=${encodeURIComponent(agentId)}&reset=${Date.now()}`)
  }

  // Authenticated user landing on /login (e.g. fresh AAD redirect back) →
  // skip the login page entirely.
  if (location.pathname === "/login" && isAuthenticated) {
    return <Navigate to="/dashboard" replace />
  }

  // Login ve tanıtım sayfaları (Hakkımızda · Ekibimiz) kabuksuz ve oturumsuz: sidebar/header yok.
  if (location.pathname === "/login" || isPublicPage(location.pathname)) {
    return (
      <>
        {location.pathname === "/login" ? (
          <LoginPage />
        ) : (
          <Suspense fallback={null}>
            {publicPagePath(location.pathname) === ABOUT_PATH ? <AboutPage /> : <TeamPage />}
          </Suspense>
        )}
        <Suspense fallback={null}>
        <UpdatePrompt />
      </Suspense>
      <Toaster richColors position="bottom-center" />
      </>
    )
  }

  // MSAL still settling — render nothing rather than flashing the gate.
  if (msalSettling) {
    return null
  }

  // Auth gate — if not logged in, redirect to /login
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  /* YETKİ KAPISI — kimlik doğrulamasının HEMEN ardından, kabuktan önce.
     İstek üzerine (2026-08-28): yetki listesinde olmayan kimse uygulamaya
     girmiyor, ana sayfa ve sohbet dahil.

     Buradaki sıra bilinçli: `msalSettling` ve `isAuthenticated`
     kontrollerinden SONRA geliyor. Önce koyulsa, MSAL redirect'i işlerken
     profil bir tik boyunca boş olur ve yetkili kullanıcı kapı ekranını
     yanıp söner hâlde görürdü.

     `DashboardLayout` hiç mount edilmiyor — yani sidebar, header ve
     `FreightAutoRefresh` de. Sonuncusu asıl sebep: o bileşen girişten sonra
     arka planda freight aynasını Dataverse'ten çekiyor. Kapıyı kabuğun
     İÇİNE koymak, uygulamaya alınmayan bir kullanıcının tarayıcısına proje
     verisi indirmek olurdu. */
  // Yetki satırı Dataverse'ten (tyro) geliyor: gelene kadar hiçbir şey çizilmez (kabuk sonra
  // kilitli→açık titremesin). Sorulamadıysa "yetkin yok" denmez, tekrar denetilir.
  if (accessStatus.status === "loading") {
    return <BootScreen />
  }

  // Sabit Giderler kapsamı (şirket, merkez, hesap, fiş kuralı) tyro'deki tanım tablolarından gelir:
  // okunamazsa kabuk açılmaz (boş listeyle hesap yapılmaz), aynı ekranda yeniden denenir.
  const definitionsFailed = definitionsStatus.status === "error"
  if (accessStatus.status === "error" || definitionsFailed || !canEnterApp(access)) {
    const accessFailed = accessStatus.status === "error"
    return (
      <>
        <NotAuthorizedApp
          failed={accessFailed || (definitionsFailed && canEnterApp(access))}
          error={accessFailed ? accessStatus.error : definitionsStatus.error}
          onRetry={accessFailed ? accessStatus.retry : definitionsStatus.retry}
        />
        <Suspense fallback={null}>
          <UpdatePrompt />
        </Suspense>
        <Toaster richColors position="bottom-center" />
      </>
    )
  }

  if (definitionsStatus.status !== "ready") {
    return <BootScreen />
  }

  return (
    <>
      <DashboardLayout
        app={app}
        activeId={activeId}
        onActiveIdChange={handleActiveIdChange}
        onNewChat={handleNewChat}
        chatMode={chatMode}
        onCloseDock={() => setDockOpen(false)}
        onToggleDock={() => setDockOpen((v) => !v)}
        onExpandChatToPage={() => {
          setDockOpen(false)
          navigate("/chat")
        }}
        // Passed as a slot, not as a child among the routes: the layout puts
        // it in the chat column so it keeps one parent in every mode.
        chatSlot={
          <AppErrorBoundary area="chat">
          <PersistentChat
            isChat={isChat}
            visible={chatMode !== "hidden"}
            // Sayfanın sahibi asistan — panel bu sayfada açılırken onunla
            // açılsın diye (bkz. lib/surfaceAgent.js).
            surfaceAgent={surfaceAgentFor(location.pathname)}
          />
          </AppErrorBoundary>
        }
      >
        {/* Sayfalar ve sohbet AYRI sınırlarda (chatSlot yukarıda): biri
            çökerse diğeri yaşamalı. */}
        <AppErrorBoundary area="pages">
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route
            path="/dashboard"
            element={
              <LandingGate home={homePathFor(access)}>
                <AppLauncher onOpenChat={handleOpenChatWithAgent} onNewChat={handleNewChat} />
              </LandingGate>
            }
          />
          {/* Element is null: PersistentChat above owns the chat UI. The route
              still has to exist so "/chat" doesn't fall through to the
              catch-all redirect. */}
          <Route path="/chat" element={null} />
          <Route path="/cbot" element={<Navigate to={CBOT_HOME} replace />} />
          <Route
            path="/cbot/*"
            element={
              <Guarded permission={PERMISSIONS.CBOT_VIEW} labelKey="cbot.title">
                <CbotRoutes />
              </Guarded>
            }
          />
          {/* tyroEnergy: rotalar ve izinleri `nonagro/energyRoutes.jsx`te. */}
          {energyRoutes({ Guarded, FixedCostsPage })}
          <Route
            path="/vessels"
            element={
              <Guarded permission={PERMISSIONS.VESSELS_VIEW} labelKey="nav.vessels">
                <TradeVesselsRoute />
              </Guarded>
            }
          />
          {/* Deep link to a single voyage — same page, project preselected.
              Aynı izin: derin bağlantı, yetkilendirmenin arka kapısı olmasın. */}
          <Route
            path="/vessels/:projectId"
            element={
              <Guarded permission={PERMISSIONS.VESSELS_VIEW} labelKey="nav.vessels">
                <TradeVesselsRoute />
              </Guarded>
            }
          />
          <Route
            path="/em-overview"
            element={
              <Guarded permission={PERMISSIONS.EM_OVERVIEW_VIEW} labelKey="nav.emOverview">
                <TradeOverviewRoute />
              </Guarded>
            }
          />
          {/* Projeler: yetki tablosunda ekran listesi Projeler'i taşıyanlar. */}
          <Route
            path="/data"
            element={
              <Guarded permission={PERMISSIONS.DATA_VIEW} labelKey="nav.data">
                <DataManagementPage />
              </Guarded>
            }
          />
          <Route
            path="/fixed-costs"
            element={
              <Guarded permission={PERMISSIONS.FIXED_COSTS_VIEW} labelKey="nav.fixedCosts">
                <FixedCostsPage />
              </Guarded>
            }
          />
          {/* Kullanıcı menüsündeki dört öğenin (Profil · Tercihler ·
              Bildirimler · Yetkilerim) tek varış noktası; hangisine
              basıldığını `?tab=` söylüyor. İzin kapısı YOK: sayfa
              kullanıcının kendi verisini gösteriyor. */}
          <Route
            path="/profile"
            element={
              <Suspense fallback={<PageFallback />}>
                <ProfilePage />
              </Suspense>
            }
          />
          {/* Yenilikler: uygulamaya gelen değişikliklerin tam listesi.
              İzin kapısı YOK — kaydın kendi `route` alanı zaten yetkisi
              olmayana o satırı göstermiyor (bkz. changelog.js). */}
          {/* Bildirimler: uyarıların kalıcı yeri. İzin kapısı YOK — sayfa
              zaten yalnız kullanıcının KENDİ uyarılarını gösteriyor ve
              motor `canOpenRoute(…, "fixed-costs")` olmayan için hiç
              çalışmıyor; sayfa o durumda bunu açıkça yazıyor. */}
          <Route
            path="/notifications"
            element={
              <Suspense fallback={<PageFallback />}>
                <AlertsPage />
              </Suspense>
            }
          />
          <Route
            path="/whats-new"
            element={
              <Suspense fallback={<PageFallback />}>
                <WhatsNewPage />
              </Suspense>
            }
          />
          {/* Ayarlar YALNIZCA yöneticide (2026-08-29, istek üzerine).
              Sessiz yönlendirme değil kapalı kapı: yer imi koymuş kullanıcı
              uygulamayı bozuk sanmasın (gerekçe `RequirePermission.jsx`). */}
          {/* Güvenlik: yetki denetim raporu, YALNIZCA yönetici. Ayarların
              bir sekmesiydi; kendi sayfasına taşındı (2026-08-29, istek
              üzerine) — rapor bir tercih ekranının içine sığmıyordu. */}
          <Route path="/security" element={<GuardedSecurity />} />
          <Route path="/definitions" element={<GuardedDefinitions />} />
          {/* ⚠️ ESKİ AYARLAR ADRESİ YÖNLENDİRİLİR, 404 OLMAZ. Sayfa
              2026-09-10'da kaldırıldı ve sekmeleri Profilim'e taşındı; yer
              imi koymuş ya da bir destek turunda adres almış kullanıcı boş
              bir sayfa değil, aradığı şeyi bulur. Emsal: `/data` yeniden
              adlandırıldığında adresi bilerek korunmuştu. */}
          <Route path="/settings" element={<Navigate to="/profile?tab=catalog" replace />} />
          <Route
            path="/help"
            element={
              <Suspense fallback={<PageFallback />}>
                <HelpPage />
              </Suspense>
            }
          />
          {/* 404 — SESSİZ YÖNLENDİRME DEĞİL. Burada `<Navigate
              to="/dashboard">` duruyordu: kırık bir link ya da bayat bir yer
              imi kullanıcıyı sessizce ana sayfaya atıyor, o da tıkladığı
              bağlantının çalışmadığını hiç öğrenemiyordu. Sahne adresi de
              yazar — bu ekranın en olası sebebi bir yazım hatası. */}
          <Route path="*" element={<NotFound />} />
        </Routes>
        </AppErrorBoundary>
      </DashboardLayout>
      {/* ⚠️ YENİ SÜRÜM KARTI BU DALDA YOKTU (2026-09-23'e kadar): yalnız
          `/login` dalında mount ediliyordu, yani giriş yapmış kullanıcı
          kartı ancak çıkış yapınca görüyordu. Üç dalda da var. */}
      <Suspense fallback={null}>
        <UpdatePrompt />
        <SessionWatch />
      </Suspense>
      {/* Telefonda alt sekme çubuğunun üstünde açılır. */}
      <Toaster richColors position="bottom-center" mobileOffset={{ bottom: "calc(5.25rem + env(safe-area-inset-bottom))" }} />
    </>
  )
}

export default App
