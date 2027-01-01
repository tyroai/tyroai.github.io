import { lazy, Suspense, useEffect, useState } from "react"
import { Routes, Route, Navigate, useLocation, useNavigate, useSearchParams } from "react-router-dom"
import { onOpenChat, requestFocusComposer } from "@/lib/chatBus"
import { surfaceAgentFor } from "@/lib/surfaceAgent"
import { useIsAuthenticated, useMsal } from "@azure/msal-react"
import { InteractionStatus } from "@azure/msal-browser"
import { isMsalConfigured, MOCK_LOGGED_IN_KEY } from "@/lib/msal"
import { trackAppPage } from "@/lib/appSession"
import { Toaster } from "@/components/ui/sonner"
import { DashboardLayout } from "@/components/layout/DashboardLayout"
import { AppErrorBoundary } from "@/components/common/AppErrorBoundary"

const HelpPage = lazy(() =>
  import("@/components/help/HelpPage").then((m) => ({ default: m.HelpPage })),
)
const AboutPage = lazy(() =>
  import("@/components/about/AboutPage").then((m) => ({ default: m.AboutPage })),
)
const TeamPage = lazy(() =>
  import("@/components/team/TeamPage").then((m) => ({ default: m.TeamPage })),
)
const UpdatePrompt = lazy(() =>
  import("@/components/common/UpdatePrompt").then((m) => ({ default: m.UpdatePrompt })),
)
const SessionWatch = lazy(() => import("@/components/common/SessionWatch"))

const CbotRoutes = lazy(() => import("@/cbot/CbotRoutes").then((m) => ({ default: m.CbotRoutes })))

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

const ProfilePage = lazy(() =>
  import("@/components/profile/ProfilePage").then((m) => ({ default: m.ProfilePage })),
)

const AlertsPage = lazy(() =>
  import("@/components/alerts/AlertsPage").then((m) => ({ default: m.AlertsPage })),
)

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




function Guarded({ permission, labelKey, children }) {
  const { t } = useLocale()
  return (
    <RequirePermission permission={permission} pageLabel={t(labelKey)}>
      <Suspense fallback={<PageFallback />}>{children}</Suspense>
    </RequirePermission>
  )
}

function PersistentChat({ isChat, visible, surfaceAgent }) {
  const [params] = useSearchParams()
  const resetParam = params.get("reset")
  const agentParam = params.get("agent")

  const [latched, setLatched] = useState(() => ({
    mounted: visible,
    key: resetParam ?? "0",
    agent: agentParam,
  }))
  const wantsNewChat =
    resetParam !== null && (resetParam !== latched.key || agentParam !== latched.agent)
  if ((visible && !latched.mounted) || (isChat && wantsNewChat)) {
    setLatched({
      mounted: true,
      key: wantsNewChat ? resetParam : latched.key,
      agent: wantsNewChat ? agentParam : latched.agent,
    })
  }

  if (!latched.mounted) return null

  return (
    <Suspense fallback={<PageFallback />}>
    <ChatScreen
      key={latched.key}
      initialAgent={latched.agent}
      surfaceAgent={surfaceAgent}
      onScreen={visible}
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
  const activeApp = useActiveApp(location.pathname)
  const appAllowed = {
    cbot: can(access, PERMISSIONS.CBOT_VIEW),
    nonagro: can(access, PERMISSIONS.NONAGRO_VIEW),
  }
  const app = appAllowed[activeApp] ? activeApp : "trade"

  const msalSettling = isMsalConfigured && inProgress !== InteractionStatus.None

  const isAuthenticated = isMsalConfigured
    ? isMsalAuthenticated || !!instance.getActiveAccount()
    : readMockLoggedIn()

  const activeId = resolveActiveId(location.pathname)
  const isChat = location.pathname === "/chat"
  const [dockOpen, setDockOpen] = useState(false)
  const chatMode = isChat ? "page" : dockOpen && app !== "cbot" ? "dock" : "hidden"

  useEffect(() => {
    return onOpenChat(() => {
      if (location.pathname === "/chat") return
      if (isCbotPath(location.pathname)) navigate("/chat")
      else setDockOpen(true)
    })
  }, [location.pathname, navigate])

  useEffect(() => {
    if (location.pathname !== "/chat") return
    if (!new URLSearchParams(location.search).get("new")) return
    navigate(`/chat?reset=${Date.now()}`, { replace: true })
    requestFocusComposer()
  }, [location.pathname, location.search, navigate])

  const inApp =
    isAuthenticated &&
    !msalSettling &&
    accessStatus.status === "ready" &&
    canEnterApp(access) &&
    location.pathname !== "/login" &&
    !isPublicPage(location.pathname)
  useEffect(() => {
    if (inApp) trackAppPage(location.pathname, location.search)
  }, [inApp, location.pathname, location.search])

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

  if (location.pathname === "/login" && isAuthenticated) {
    return <Navigate to="/dashboard" replace />
  }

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

  if (msalSettling) {
    return null
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  if (accessStatus.status === "loading") {
    return <BootScreen />
  }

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
        chatSlot={
          <AppErrorBoundary area="chat">
          <PersistentChat
            isChat={isChat}
            visible={chatMode !== "hidden"}
            surfaceAgent={surfaceAgentFor(location.pathname)}
          />
          </AppErrorBoundary>
        }
      >
        {
}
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
          {
}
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
          { }
          {energyRoutes({ Guarded, FixedCostsPage })}
          <Route
            path="/vessels"
            element={
              <Guarded permission={PERMISSIONS.VESSELS_VIEW} labelKey="nav.vessels">
                <TradeVesselsRoute />
              </Guarded>
            }
          />
          {
}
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
          { }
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
          {
}
          <Route
            path="/profile"
            element={
              <Suspense fallback={<PageFallback />}>
                <ProfilePage />
              </Suspense>
            }
          />
          {
}
          {
}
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
          {
}
          {
}
          <Route path="/security" element={<GuardedSecurity />} />
          <Route path="/definitions" element={<GuardedDefinitions />} />
          {
}
          <Route path="/settings" element={<Navigate to="/profile?tab=catalog" replace />} />
          <Route
            path="/help"
            element={
              <Suspense fallback={<PageFallback />}>
                <HelpPage />
              </Suspense>
            }
          />
          {
}
          <Route path="*" element={<NotFound />} />
        </Routes>
        </AppErrorBoundary>
      </DashboardLayout>
      {
}
      <Suspense fallback={null}>
        <UpdatePrompt />
        <SessionWatch />
      </Suspense>
      { }
      <Toaster richColors position="bottom-center" mobileOffset={{ bottom: "calc(5.25rem + env(safe-area-inset-bottom))" }} />
    </>
  )
}

export default App
