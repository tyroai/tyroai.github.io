import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react"
import { useNavigate } from "react-router-dom"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { AppSidebar } from "./Sidebar"
import { ChatDock } from "./ChatDock"
import { PageDockColumn } from "./PageDock"
import { PageDockContext, usePageDockState } from "./pageDockState"
import { Header } from "./Header"
import { CommandPalette } from "@/components/common/CommandPalette"
import { WarmStart } from "@/features/chat/WarmStart"
import { primeCelebrations } from "@/hooks/useCelebrations"
import { EdgeNotch } from "./EdgeNotch"
import { EdgeNotchFrame } from "./EdgeNotchFrame"
import { MobileNotch } from "./MobileNotch"
import { ShellNotices } from "./ShellNotices"
import { useNotchEdge } from "./useNotchEdge"
import { useMediaQuery } from "@/hooks/useMediaQuery"
import { usePwaInstall } from "@/hooks/usePwaInstall"
import { edgeNotchScope } from "@/lib/edgeNotchState"
import { NO_NOTCH_PAGE_IDS } from "@/lib/navGroups"

const WhatsNewDialog = lazy(() =>
  import("@/features/changelog/WhatsNewDialog").then((m) => ({ default: m.WhatsNewDialog })),
)
const IosInstallGuide = lazy(() => import("@/components/common/IosInstallGuide"))
import { useHotkey } from "@/hooks/useHotkey"
import { cn } from "@/lib/utils"

export function DashboardLayout({
  children,
  activeId,
  onActiveIdChange,
  onNewChat,
  onOpenChatWithAgent,
  chatSlot,
  chatMode = "hidden",
  onCloseDock,
  onExpandChatToPage,
  onToggleDock,
}) {
  const navigate = useNavigate()
  const pwa = usePwaInstall()
  const dock = usePageDockState()
  const dockValue = useMemo(
    () => ({ target: dock.target, setOwner: dock.setOwner }),
    [dock.target, dock.setOwner],
  )
  const prevDock = useRef({ owner: null, chat: chatMode })
  useEffect(() => {
    const was = prevDock.current
    const panelOpened = dock.owner && dock.owner !== was.owner
    const chatOpened = chatMode === "dock" && was.chat !== "dock"
    if (panelOpened && chatMode === "dock") onCloseDock?.()
    else if (chatOpened && dock.owner) dock.owner.close()
    prevDock.current = { owner: dock.owner, chat: chatMode }
  }, [dock.owner, chatMode, onCloseDock])
  const [searchOpen, setSearchOpen] = useState(false)
  useHotkey("mod+k", () => setSearchOpen((v) => !v))

  useEffect(() => {
    primeCelebrations()
  }, [])

  const wideNotch = useMediaQuery("(min-width: 1024px)")
  const notch = !NO_NOTCH_PAGE_IDS.includes(activeId)
  const mainRef = useRef(null)
  useNotchEdge(mainRef)
  const docked = chatMode === "dock" || (Boolean(dock.owner) && chatMode !== "page")

  return (
    <SidebarProvider
      className="bg-sidebar h-[100dvh] pwa:h-screen overflow-hidden"
      style={{
        "--sidebar-width": "15rem",
        "--sidebar-width-icon": "3rem",
      }}
    >
      {
}
      <Suspense fallback={null}>
        <WhatsNewDialog />
        {pwa.ios && <IosInstallGuide />}
      </Suspense>
      {
}
      <WarmStart />
      <AppSidebar
        activeId={activeId}
        onSelectActiveId={onActiveIdChange}
        onNewChat={onNewChat}
        onOpenChatWithAgent={onOpenChatWithAgent}
      />
      <SidebarInset
        className={cn(
          "bg-background overflow-hidden md:m-2 md:ml-0 md:rounded-xl md:shadow-sm md:peer-data-[state=collapsed]:ml-2 md:transition-[margin] md:duration-200 md:ease-linear",
          "pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] md:pt-0 md:pb-0",
          "min-h-0",
        )}
      >
        <Header
          activeId={activeId}
          onOpenSearch={() => setSearchOpen(true)}
          onToggleDock={onToggleDock}
          dockOpen={chatMode === "dock"}
        />
        { }
        <ShellNotices />
        {
}
        {
}
        <div className="relative flex min-h-0 flex-1 overflow-hidden">
          {
}
          {notch &&
            (wideNotch ? (
              <EdgeNotchFrame>
                <EdgeNotch scope={edgeNotchScope(activeId)} />
              </EdgeNotchFrame>
            ) : (
              <MobileNotch />
            ))}
          <PageDockContext.Provider value={dockValue}>
            <main
              ref={mainRef}
              data-notch={notch ? "on" : undefined}
              data-docked={docked ? "" : undefined}
              className={cn(
                "flex min-h-0 flex-1 flex-col overflow-hidden",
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
          <ChatDock mode={chatMode} onClose={onCloseDock} onExpandToPage={onExpandChatToPage}>
            {chatSlot}
          </ChatDock>
        </div>
      </SidebarInset>
      <CommandPalette
        open={searchOpen}
        onOpenChange={setSearchOpen}
        onNavigate={navigate}
        onNewChat={onNewChat}
      />
    </SidebarProvider>
  )
}
