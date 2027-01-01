import { lazy, Suspense, useEffect, useRef, useState } from "react"
import {
  Routes,
  Route,
  Navigate,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom"
import { onCloseChat, onOpenChat, setPendingAsk } from "@/lib/chatBus"
import { onBackStep } from "@/hooks/useBackToClose"
import { usePageAccess } from "@/hooks/usePageAccess"
import { ConfigProvider } from "@/providers/ConfigProvider"
import { findRedirect } from "@/lib/findScope"
import { prefetchOnIdle, ROUTE_CHUNKS } from "@/lib/routeChunks"
import { MeetingSummaryHost } from "@/features/myspace/summary/MeetingSummaryHost"
import { WeatherDetailHost } from "@/features/myspace/weather/WeatherDetailHost"
import "@/shellSlots"
import { MeetingAlertHost } from "@/features/meeting-alert/MeetingAlertHost"
import { DashboardLayout } from "@/components/layout/DashboardLayout"
import { GatedRoute } from "@/components/layout/GatedRoute"
import { ErrorBoundary } from "@/components/common/ErrorBoundary"
import { trackAppPage } from "@/lib/appSession"

const ChatScreen = lazy(ROUTE_CHUNKS["chat"])
const AppLauncher = lazy(ROUTE_CHUNKS["dashboard"])
const HelpPage = lazy(ROUTE_CHUNKS["help"])

const ProfilePage = lazy(ROUTE_CHUNKS["profile"])

const WhatsNewPage = lazy(ROUTE_CHUNKS["whats-new"])

const SecurityPage = lazy(ROUTE_CHUNKS["security"])

const FeedPage = lazy(ROUTE_CHUNKS["feed"])
const FindPage = lazy(ROUTE_CHUNKS["find"])

const MySpacePage = lazy(ROUTE_CHUNKS["myspace"])

const TodoPage = lazy(ROUTE_CHUNKS["todo"])
const SelfServicePage = lazy(ROUTE_CHUNKS["selfservice"])
const SelfServiceV2Page = lazy(ROUTE_CHUNKS["selfservicev2"])
const TibotPage = lazy(ROUTE_CHUNKS.tibot)
const ApprovalsPage = lazy(ROUTE_CHUNKS.approvals)
const RmSection = lazy(ROUTE_CHUNKS.rm)
const TibotSection = lazy(ROUTE_CHUNKS.tyrotibot)
const SECTION_PAGES = [
  ["/rm", RmSection],
  ["/tyro-ticket", TibotSection],
]
const WidgetsPage = lazy(ROUTE_CHUNKS["widgets"])
const PlanPage = lazy(ROUTE_CHUNKS["plan"])

const GATED_PAGES = [
  ["/tibot", "tibot", TibotPage],
  ["/approvals", "approvals", ApprovalsPage],
  ["/plan", "plan", PlanPage],
]

const PATH_TO_ID = {
  "/dashboard": "dashboard",
  "/chat": "chat",
  "/feed": "feed",
  "/find": "find",
  "/myspace": "myspace",
  "/todo": "todo",
  "/plan": "plan",
  "/self-service": "selfservice",
  "/self-service-v2": "selfservicev2",
  "/tibot": "tibot",
  "/tyro-ticket": "tyrotibot",
  "/approvals": "approvals",
  "/widgets": "widgets",
  "/help": "help",
  "/profile": "profile",
  "/whats-new": "whats-new",
  "/security": "security",
  "/rm": "rm",
}

const ID_TO_PATH = {
  dashboard: "/dashboard",
  chat: "/chat",
  feed: "/feed",
  find: "/find",
  myspace: "/myspace",
  todo: "/todo",
  plan: "/plan",
  selfservice: "/self-service",
  selfservicev2: "/self-service-v2",
  tibot: "/tibot",
  tyrotibot: "/tyro-ticket",
  approvals: "/approvals",
  widgets: "/widgets",
  help: "/help",
  profile: "/profile",
  "whats-new": "/whats-new",
  security: "/security",
  rm: "/rm",
}

function PersistentChat({ isChat, visible }) {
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
    <Suspense fallback={null}>
      <ChatScreen
        key={latched.key}
        initialAgent={latched.agent}
        onScreen={visible}
        inDock={!isChat}
      />
    </Suspense>
  )
}

function App() {
  const navigate = useNavigate()
  const location = useLocation()
  const access = usePageAccess()

  const activeId = PATH_TO_ID[location.pathname] ?? "myspace"
  const isChat = location.pathname === "/chat"
  const [dockOpen, setDockOpen] = useState(false)
  const chatMode = isChat ? "page" : dockOpen ? "dock" : "hidden"

  useEffect(() => {
    return onOpenChat(() => {
      if (location.pathname !== "/chat") setDockOpen(true)
    })
  }, [location.pathname])
  useEffect(() => onCloseChat(() => setDockOpen(false)), [])
  useEffect(
    () => trackAppPage(location.pathname, location.search),
    [location.pathname, location.search],
  )
  const accessRef = useRef(access)
  useEffect(() => {
    accessRef.current = access
  })
  useEffect(
    () =>
      prefetchOnIdle((id) => {
        const key = id === "selfservice" ? "selfService" : id
        return id === "chat" || accessRef.current[key] === true
      }),
    [],
  )

  function handleActiveIdChange(id) {
    const path = ID_TO_PATH[id] ?? "/myspace"
    navigate(path)
  }

  function handleNewChat(ask) {
    if (ask?.question) {
      setPendingAsk({
        question: ask.question,
        agent: ask.agentName,
        kind: "brief",
        windowId: ask.windowId,
      })
      navigate("/chat")
    } else if (ask?.navigateOnly) {
      navigate("/chat")
    } else {
      navigate(`/chat?reset=${Date.now()}`)
    }
  }

  function handleOpenChatWithAgent(agentId) {
    navigate(`/chat?agent=${encodeURIComponent(agentId)}&reset=${Date.now()}`)
  }

  return (
    <>
      <DashboardLayout
        activeId={activeId}
        onActiveIdChange={handleActiveIdChange}
        onNewChat={handleNewChat}
        onOpenChatWithAgent={handleOpenChatWithAgent}
        chatMode={chatMode}
        onCloseDock={() => setDockOpen(false)}
        onToggleDock={() => setDockOpen((v) => !v)}
        onExpandChatToPage={() => {
          setDockOpen(false)
          navigate("/chat", { replace: onBackStep() })
        }}
        chatSlot={<PersistentChat isChat={isChat} visible={chatMode !== "hidden"} />}
      >
        {
}
        <ErrorBoundary
          scope="page"
          resetKey={location.pathname}
          onHome={() => navigate("/myspace")}
        >
          <Routes>
            {
}
            <Route path="/" element={<Navigate to="/myspace" replace />} />
            { }
            <Route
              path="/dashboard"
              element={
                <GatedRoute
                  allow={access.solutions}
                  wait={access.pending.solutions}
                  home={access.home}
                >
                  <AppLauncher onOpenChat={handleOpenChatWithAgent} onNewChat={handleNewChat} />
                </GatedRoute>
              }
            />
            {
}
            <Route path="/chat" element={null} />
            {
}
            <Route path="/settings" element={<Navigate to="/profile?tab=catalog" replace />} />
            <Route
              path="/help"
              element={
                <Suspense fallback={null}>
                  <HelpPage />
                </Suspense>
              }
            />
            <Route
              path="/profile"
              element={
                <Suspense fallback={null}>
                  <ProfilePage />
                </Suspense>
              }
            />
            {
}
            {
}
            <Route
              path="/security"
              element={
                <GatedRoute
                  allow={access.security}
                  wait={access.pending.security}
                  home={access.home}
                >
                  <SecurityPage />
                </GatedRoute>
              }
            />
            {
}
            <Route path="/authorizations" element={<Navigate to="/security?tab=users" replace />} />
            {
}
            <Route
              path="/feed"
              element={
                access.feed ? (
                  findRedirect(location.search) != null ? (
                    <Navigate
                      to={{ pathname: "/find", search: findRedirect(location.search) }}
                      replace
                    />
                  ) : (
                    <Suspense fallback={null}>
                      <FeedPage />
                    </Suspense>
                  )
                ) : access.pending.feed ? null : (
                  <Navigate to={access.home} replace />
                )
              }
            />
            { }
            <Route
              path="/find"
              element={
                <GatedRoute allow={access.find} wait={access.pending.feed} home={access.home}>
                  <FindPage />
                </GatedRoute>
              }
            />
            { }
            <Route
              path="/myspace"
              element={
                <GatedRoute allow={access.myspace} wait={access.pending.myspace} home={access.home}>
                  <MySpacePage onOpenChat={handleOpenChatWithAgent} onNewChat={handleNewChat} />
                </GatedRoute>
              }
            />
            {
}
            <Route
              path="/calendar"
              element={<Navigate to={{ pathname: "/plan", search: location.search }} replace />}
            />
            { }
            <Route
              path="/todo"
              element={
                <GatedRoute allow={access.todo} wait={access.pending.todo} home={access.home}>
                  <TodoPage />
                </GatedRoute>
              }
            />
            { }
            <Route
              path="/self-service"
              element={
                access.selfService ? (
                  <Suspense fallback={null}>
                    { }
                    {access.selfServiceV2 ? <SelfServiceV2Page /> : <SelfServicePage />}
                  </Suspense>
                ) : access.pending.selfService ? null : (
                  <Navigate to={access.home} replace />
                )
              }
            />
            {
}
            <Route
              path="/self-service-v2"
              element={
                <GatedRoute
                  allow={access.selfServiceDv}
                  wait={access.pending.selfServiceDv}
                  home={access.home}
                >
                  <SelfServiceV2Page via="dv" />
                </GatedRoute>
              }
            />
            {GATED_PAGES.map(([path, key, Page]) => (
              <Route
                key={path}
                path={path}
                element={
                  <GatedRoute allow={access[key]} wait={access.pending[key]} home={access.home}>
                    <Page />
                  </GatedRoute>
                }
              />
            ))}
            { }
            <Route
              path="/widgets"
              element={
                <GatedRoute allow={access.widgets} wait={access.pending.widgets} home={access.home}>
                  <WidgetsPage onOpenChat={handleOpenChatWithAgent} onNewChat={handleNewChat} />
                </GatedRoute>
              }
            />
            {SECTION_PAGES.map(([path, Page]) => (
              <Route
                key={path}
                path={path}
                element={
                  <Suspense fallback={null}>
                    <Page />
                  </Suspense>
                }
              />
            ))}
            <Route
              path="/whats-new"
              element={
                <Suspense fallback={null}>
                  <WhatsNewPage />
                </Suspense>
              }
            />
            <Route path="*" element={<Navigate to="/myspace" replace />} />
          </Routes>
        </ErrorBoundary>
      </DashboardLayout>
      { }
      <MeetingSummaryHost />
      { }
      <WeatherDetailHost />
      { }
      <MeetingAlertHost />
    </>
  )
}

export default function SignedInApp() {
  return (
    <ConfigProvider>
      <App />
    </ConfigProvider>
  )
}
