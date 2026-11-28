import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react"
import { useNavigate } from "react-router-dom"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { FreightAutoRefresh } from "@/freight/components/FreightAutoRefresh"

// Yenilikler penceresi TEMBEL: `changelog.js` yalnız büyüyor ve doğrudan
// import etmek onu giriş paketine çivilerdi (bkz. NavUser'daki aynı karar).
// Pencere zaten çoğu açılışta hiçbir şey çizmiyor.
// Uyarı motoru ve penceresi de tembel: kural freight veri katmanını
// çekiyor ve o katman giriş paketine ASLA girmemeli (ölçüldü: bir kez
// girdi ve giriş yükü 489 → 504 KB oldu).
const AlertsEngine = lazy(() =>
  import("@/components/alerts/AlertsEngine").then((m) => ({ default: m.AlertsEngine })),
)
const AlertsDialog = lazy(() =>
  import("@/components/alerts/AlertsDialog").then((m) => ({ default: m.AlertsDialog })),
)

// iPhone/iPad Safari kurulum tarifi: yalnız orada iner (kullanıcı menüsü açar).
const IosInstallGuide = lazy(() => import("@/components/common/IosInstallGuide"))
const WhatsNewDialog = lazy(() =>
  import("@/components/changelog/WhatsNewDialog").then((m) => ({ default: m.WhatsNewDialog })),
)
import { WarmStart } from "@/components/chat/WarmStart"
import { RouteFocus } from "@/components/common/RouteFocus"
import { OfflineBanner } from "@/components/common/OfflineBanner"


import { AppSidebar } from "./Sidebar"
import { ChatDock } from "./ChatDock"
import { PageDockColumn } from "./PageDock"
import { PageDockContext, usePageDockState } from "./pageDockState"
import { Header } from "./Header"
import { EdgeNotch } from "./EdgeNotch"
import { MobileNotch } from "./MobileNotch"
import { MobileTabBar } from "./MobileTabBar"
import { TabletRail } from "./TabletRail"
import { CommandPalette } from "@/components/common/CommandPalette"
import { useHotkey } from "@/hooks/useHotkey"
import { useMediaQuery } from "@/hooks/useMediaQuery"
import { useIsMobile } from "@/hooks/use-mobile"
import { usePwaInstall } from "@/hooks/usePwaInstall"
import { useVisualViewport } from "@/hooks/useVisualViewport"
import { useLocale } from "@/hooks/useLocale"
import { PAGE_LABEL_KEY } from "@/lib/pageLabels"
import { cn } from "@/lib/utils"

export function DashboardLayout({
  children,
  activeId,
  app = "trade",
  onActiveIdChange,
  onNewChat,
  // The chat element, rendered here rather than among the routes so that it
  // keeps ONE parent across page / dock / hidden — see ChatDock and
  // PersistentChat.
  chatSlot,
  chatMode = "hidden",
  onCloseDock,
  onExpandChatToPage,
  onToggleDock,
}) {
  const navigate = useNavigate()
  const { t } = useLocale()
  const pwa = usePwaInstall()
  const mainRef = useRef(null)
  const [searchOpen, setSearchOpen] = useState(false)
  useHotkey("mod+k", () => setSearchOpen((v) => !v))

  const dock = usePageDockState()
  const dockValue = useMemo(
    () => ({ target: dock.target, setOwner: dock.setOwner }),
    [dock.target, dock.setOwner],
  )
  // Kenar tek panel taşır: sohbet ile sayfa paneli (Güvenlik'in ayrıntısı) aynı anda açık olmaz —
  // ikisi birden listeyi ezerdi. Son açılan kazanır.
  // Sekme başlığı sayfayı söyler (WCAG 2.4.2): sekmeler arasında ve ekran okuyucuda hangi sayfa açık.
  useEffect(() => {
    const brand = app === "cbot" ? t("app.cbot") : app === "nonagro" ? t("app.nonagro") : "tyro Trade"
    document.title = `${t(PAGE_LABEL_KEY[activeId] ?? "nav.dashboard")} · ${brand}`
  }, [activeId, app, t])
  const prevDock = useRef({ owner: null, chat: chatMode })
  useEffect(() => {
    const was = prevDock.current
    const panelOpened = dock.owner && dock.owner !== was.owner
    const chatOpened = chatMode === "dock" && was.chat !== "dock"
    if (panelOpened && chatMode === "dock") onCloseDock?.()
    else if (chatOpened && dock.owner) dock.owner.close()
    prevDock.current = { owner: dock.owner, chat: chatMode }
  }, [dock.owner, chatMode, onCloseDock])

  // KABUK, KLAVYE AÇIKKEN GÖRÜNEN ALANA ÇAKILIR.
  //
  // Kökün yüksekliği `100dvh` (PWA'da `100vh`) ve iOS klavye açılınca
  // İKİSİNİ DE küçültmüyor — yalnız `visualViewport` küçülüyor. Yani kabuk
  // görünen alandan yüksek kalıyor, akıştaki her besteci klavyenin altına
  // düşüyor ve Safari odaklanan alanı göstermek için düzen görüntü alanını
  // yukarı kaydırıyor: kullanıcının gördüğü "besteci yukarı fırladı,
  // neredeyse görünmüyor" tam olarak bu.
  //
  // Ölçüldü (gerçek render, sahte iOS klavyesi): sohbet paneli TABLETTE bir
  // KOLON (`useIsMobile` 768'de kesiyor) ve kendi sabitlemesi orada hiç
  // çalışmıyordu — besteci görünen alanın 328px ALTINDA kalıyordu (820×1180
  // ve 768×1024, iki ölçüde de). `/chat` sayfa modunda aynı hata TELEFONDA
  // da vardı (−216px). Düzeltmeden sonra üçünde de besteci klavyenin hemen
  // üstünde (tablette 8px, o da `md:m-2` payı).
  //
  // ⚠️ Yalnız yükseklik vermek YETMEZ, iki sebeple: (1) shadcn'in kök
  // sarmalayıcısı `min-h-svh` taşıyor ve o ALT SINIR yüksekliği eziyor —
  // `minHeight: 0` şart; (2) iOS düzen görüntü alanını kaydırdığında
  // (`offsetTop > 0`) akıştaki kabuk görünen alanın ÜSTÜNDE kalıyor ve
  // besteciyle klavye arasında ölü bir bant bırakıyor (ölçüldü: telefonda
  // 120px). Panelin kendi çözümünün aynısı gerekiyor: SABİT konum +
  // `top: offsetTop`.
  //
  // Klavye kapalıyken HİÇBİR ŞEY yazılmaz — sınıflardaki dvh devralır.
  //
  // ⚠️ "HER ZAMAN fixed" DENENDİ VE GERİ ALINDI (2026-09-04). Gerekçesi
  // makuldü (konumlama modeli etkileşimin ortasında değişmesin) ama sahada
  // aynı turda giren peşin pinle birlikte besteciyi ekranın dışına
  // atıyordu ve ikisini birden geri almak, hangisinin suçlu olduğunu
  // aramaktan hızlıydı. Yeniden denenecekse TEK BAŞINA denenmeli.
  const { height: viewportHeight, offsetTop: viewportTop, keyboardUp } = useVisualViewport()
  const pinned =
    keyboardUp && viewportHeight
      ? {
          position: "fixed",
          left: 0,
          right: 0,
          top: viewportTop,
          height: viewportHeight,
          minHeight: 0,
          // Kabuğun ölçüsünü CSS'e de verir: sidebar rayı gibi kabuğun
          // DIŞINDA sabitlenmiş kardeşler onu buradan izliyor (index.css).
          "--vv-top": viewportTop + "px",
          "--vv-h": viewportHeight + "px",
        }
      : null
  const keyboardShell = pinned ?? {}
  const keyboardState = pinned ? "up" : "down"

  // ÇENTİK yalnız Panel ve Sohbet'te ve sohbet paneli kapalıyken (panel sağ kenarı alıyor).
  // Genişte sağ kenar rayı, darda header çizgisinin altında asılı şerit. Bu iki sayfada çentik
  // ekranda değilken posta · takvim · dosyalar header'a döner; öteki sayfalarda hiçbiri yok.
  // tyro Energy Trade'in verisini ve kabuk özelliklerini taşır (sohbet paneli, çentik, uyarılar,
  // freight aynası); yalnız CBOT ayrı bir veri grubu olarak bunlardan arınmış.
  const isTrade = app !== "cbot"
  const officeScreen = isTrade && (activeId === "dashboard" || activeId === "chat")
  const notchVisible = officeScreen && chatMode !== "dock"
  const wideNotch = useMediaQuery("(min-width: 1024px)")
  // Telefonda alt sekme çubuğu; sohbet ekranında, sohbet panelinde ve klavye açıkken yok
  // (yazma alanı ekranın altını alır).
  const isPhone = useIsMobile()
  const tabBar = isPhone && chatMode === "hidden" && keyboardState === "down"

  return (
    <SidebarProvider
      // h-[100dvh] + overflow-hidden caps the whole dashboard at the
      // viewport — without an UPPER bound at the top of the flex chain,
      // every `min-h-0` further down is toothless because the parent has
      // no defined height to constrain children against. The shadcn
      // primitive only sets `min-h-svh` (LOWER bound), so chat thread
      // content was growing the whole page and scrolling the body.
      // pwa:h-screen overrides to 100vh ONLY in installed standalone mode:
      // iOS miscomputes the dynamic viewport (dvh) on a freshly-launched
      // PWA's first paint → a bottom gap that only fills after a manual
      // scroll. 100vh is the static full-screen height that's correct from
      // frame one in standalone (no URL bar to track). Browser tabs keep
      // 100dvh. (Pattern verified against the tyrostrategy PWA.)
      className="bg-sidebar h-[100dvh] pwa:h-screen overflow-hidden"
      data-keyboard={keyboardState}
      style={{
        "--sidebar-width": "15rem",
        "--sidebar-width-icon": "3rem",
        ...keyboardShell,
      }}
    >
      {/* ⚠️ SKIP LINK, AĞACIN İLK ODAKLANABİLİR ÖĞESİ OLMAK ZORUNDA —
          yoksa "atla" diyeceği şeyin arkasında kalır. Ekranda yalnız odak
          alınca görünür (`sr-only focus:not-sr-only`): fare kullanan onu
          hiç görmez, klavyeyle gezen ilk Tab'da bulur. Sidebar 240px ve
          on beşe yakın bağlantı taşıyor; onsuz her sayfa geçişinden sonra
          menünün tamamını yeniden geçmek gerekiyordu.

          ⚠️ DOLGU `focus:` ÖNEKİYLE VERİLİR. Tailwind'in `not-sr-only`
          yardımcısı `padding: 0` basıyor ve tabandaki `px-4 py-2`yi
          EZİYOR — ölçüldü: odaklanan bağlantı 75x20px'lik, dolgusuz,
          okunmaz bir şeride dönüşüyordu. */}
      <a
        href="#main-content"
        className="sr-only rounded-lg bg-brand-deep text-sm font-semibold text-white shadow-lg focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:px-4 focus:py-2"
      >
        {t("a11y.skipToContent")}
      </a>
      <TabletRail />
      <RouteFocus targetRef={mainRef} label={t(PAGE_LABEL_KEY[activeId] ?? "nav.dashboard")} />
      <AppSidebar
        app={app}
        activeId={activeId}
        onSelectActiveId={onActiveIdChange}
        onNewChat={onNewChat}
        onOpenSearch={() => setSearchOpen(true)}
      />
      <SidebarInset
        className={cn(
          "bg-background overflow-hidden md:m-2 md:ml-0 md:rounded-xl md:shadow-sm md:peer-data-[state=collapsed]:ml-2 md:transition-[margin] md:duration-200 md:ease-linear",
          // PWA standalone (iOS Add-to-Home Screen): the webview takes the
          // FULL viewport including under the status bar / Dynamic Island
          // and the home indicator. Without these insets, the Header
          // disappears behind the system clock. Browser-tab visits get
          // insets=0, so nothing changes there.
          // Alt sekme çubuğu varken alt güvenli alanı çubuk kendisi taşır.
          "pt-[env(safe-area-inset-top)] md:pt-0 md:pb-0",
          !tabBar && "pb-[env(safe-area-inset-bottom)]",
          // `min-h-0` so this flex-1 child cannot push the parent past its
          // bounds when nested scrollers (chat thread, settings list) have
          // taller content than the viewport. Without it, the chat header /
          // composer scroll off-screen with the page.
          "min-h-0",
        )}
      >
        {/* Şerit header'ın ÜSTÜNDE: aşağı koymak onu sayfanın kendi
            kaydırıcısına sokar ve kaydırınca gözden kaybolurdu. Yukarıda
            `shrink-0` bir satır olarak kalıyor. */}
        <OfflineBanner />
        <Header
          app={app}
          activeId={activeId}
          onOpenSearch={() => setSearchOpen(true)}
          onNavigate={navigate}
          onNewChat={onNewChat}
          onToggleDock={onToggleDock}
          dockOpen={chatMode === "dock"}
          showOfficePanels={officeScreen && !notchVisible}
        />
        {/* min-h-0 here too — main is a flex-1 inside SidebarInset, same
            principle. Together with the chat root's min-h-0 (in ChatScreen)
            this makes the flex chain strictly bounded so only the chat
            scroller scrolls, never the page. */}
        {/* Row, not a single main: the chat column is a sibling of the page
            so opening it SHRINKS the page instead of covering it. On /chat the
            page hides and the chat takes the whole area — same element, same
            position in the tree, only classes change. */}
        {/* `data-notch`: çentiğin ekranda olduğunu sayfaya ve sohbete söyleyen kanal
            (`.notch-gutter`, edgeNotch.css). */}
        <div
          data-notch={notchVisible ? "on" : undefined}
          className="relative flex min-h-0 flex-1 overflow-hidden"
        >
          {notchVisible && (wideNotch ? <EdgeNotch /> : <MobileNotch />)}
          {/* ⚠️ `tabIndex={-1}`: odağı PROGRAMLA alabilir ama Tab sırasına
              GİRMEZ — fare kullanan için hiçbir şey değişmez. Rota değişince
              RouteFocus odağı buraya taşıyor; içerideki ilk düğmeye değil,
              çünkü o kullanıcıyı sayfanın ORTASINA bırakır ve üstündeki
              başlığı hiç duymaz. Skip link'in hedefi de burası. */}
          <PageDockContext.Provider value={dockValue}>
            <main
              id="main-content"
              ref={mainRef}
              tabIndex={-1}
              className={cn(
                "flex min-h-0 flex-1 flex-col overflow-hidden outline-none",
                chatMode === "page" && "hidden",
              )}
            >
              {children}
            </main>
          </PageDockContext.Provider>
          <PageDockColumn
            owner={dock.owner}
            setTarget={dock.setTarget}
            hidden={chatMode === "page"}
          />
          <ChatDock
            mode={chatMode}
            onClose={onCloseDock}
            onExpandToPage={onExpandChatToPage}
          >
            {chatSlot}
          </ChatDock>
        </div>
        {tabBar && <MobileTabBar app={app} activeId={activeId} onSelect={onActiveIdChange} />}
        {/* Renders nothing — pulls the freight mirror down once per tab after
            sign-in so Vessel Ops and E.M Overview aren't empty until someone
            visits Data Management. Mounted on the shell rather than a page so
            it runs wherever the user lands. */}
        {isTrade && <FreightAutoRefresh />}
        {/* Yenilikler penceresi: kabukta mount edilir, sayfada değil —
            kullanıcı hangi rotaya düşerse düşsün bir kez çalışsın (aynı
            gerekçe FreightAutoRefresh'te de yazılı). Kendi koşullarını
            kendisi denetler ve çoğu açılışta hiçbir şey çizmez. */}
        {/* ⚠️ SIRA BURADAKİ SATIR SIRASINA BAĞLI DEĞİL — `startupModal.js`
            beyan edilmiş bir liste tutuyor. İkisi de kararını diskteki
            işaretten SENKRON veriyor, yani `lazy()`nin hangisini önce
            çözdüğü sonucu değiştirmiyor. */}
        <Suspense fallback={null}>
          {isTrade && <AlertsEngine />}
          {isTrade && <AlertsDialog />}
          <WhatsNewDialog />
          {pwa.ios && <IosInstallGuide />}
        </Suspense>
        {/* Sohbeti kullanıcı açmadan ısıtır; kendi çizmez. Sayfada değil
            burada, çünkü kullanıcı nereye düşerse düşsün ısınma başlamalı. */}
        {isTrade && <WarmStart />}
      </SidebarInset>
      <CommandPalette
        app={app}
        open={searchOpen}
        onOpenChange={setSearchOpen}
        onNavigate={navigate}
        onNewChat={onNewChat}
      />
    </SidebarProvider>
  )
}
