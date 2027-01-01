import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react"
import { useNavigate } from "react-router-dom"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { FreightAutoRefresh } from "@/freight/components/FreightAutoRefresh"

const AlertsEngine = lazy(() =>
  import("@/components/alerts/AlertsEngine").then((m) => ({ default: m.AlertsEngine })),
)
const AlertsDialog = lazy(() =>
  import("@/components/alerts/AlertsDialog").then((m) => ({ default: m.AlertsDialog })),
)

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
import { Later } from "./Later"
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
          "--vv-top": viewportTop + "px",
          "--vv-h": viewportHeight + "px",
        }
      : null
  const keyboardShell = pinned ?? {}
  const keyboardState = pinned ? "up" : "down"

  const isTrade = app !== "cbot"
  const officeScreen = isTrade && (activeId === "dashboard" || activeId === "chat")
  const wideNotch = useMediaQuery("(min-width: 1024px)")
  const isPhone = useIsMobile()
  const notchVisible = officeScreen && (activeId === "chat" || isPhone) && chatMode !== "dock"
  const tabBar = isPhone && chatMode === "hidden" && keyboardState === "down"

  return (
    <SidebarProvider
      className="bg-sidebar h-[100dvh] pwa:h-screen overflow-hidden"
      data-keyboard={keyboardState}
      style={{
        "--sidebar-width": "232px",
        "--sidebar-width-icon": "3rem",
        ...keyboardShell,
      }}
    >
      {
}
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
      />
      <SidebarInset
        className={cn(
          "bg-background overflow-hidden md:m-2 md:ml-0 md:rounded-xl md:shadow-sm md:peer-data-[state=collapsed]:ml-2 md:transition-[margin] md:duration-200 md:ease-linear",
          "pt-[env(safe-area-inset-top)] md:pt-0 md:pb-0",
          !tabBar && "pb-[env(safe-area-inset-bottom)]",
          "min-h-0",
        )}
      >
        {
}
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
        {
}
        {
}
        {
}
        <div
          data-notch={notchVisible ? "on" : undefined}
          className="relative flex min-h-0 flex-1 overflow-hidden"
        >
          {notchVisible && (wideNotch ? <EdgeNotch /> : <MobileNotch />)}
          {
}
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
        {
}
        {isTrade && <FreightAutoRefresh />}
        {
}
        {
}
        <Suspense fallback={null}>
          {isTrade && <AlertsEngine />}
          {isTrade && <AlertsDialog />}
          <WhatsNewDialog />
          {pwa.ios && <IosInstallGuide />}
        </Suspense>
        {
}
        {isTrade && <Later><WarmStart /></Later>}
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
