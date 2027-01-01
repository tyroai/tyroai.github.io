import { lazy, Suspense, useEffect } from "react"
import { Navigate, useLocation } from "react-router-dom"
import { useIsAuthenticated, useMsal } from "@azure/msal-react"
import { InteractionStatus } from "@azure/msal-browser"
import { isMsalConfigured, MOCK_LOGGED_IN_KEY } from "@/lib/msal"
import { readDevAuthBypass } from "@/lib/devAuth"
import { useLocale } from "@/hooks/useLocale"
import { loadApp, loadLogin } from "@/lib/bootChunks"
import { ABOUT_PATH, isPublicPage, publicPagePath } from "@/lib/publicPages"
import { Toaster } from "@/components/ui/sonner"
import { UpdatePrompt } from "@/components/common/UpdatePrompt"

const App = lazy(loadApp)
const LoginPage = lazy(loadLogin)
const AboutPage = lazy(() =>
  import("@/features/about/AboutPage").then((m) => ({ default: m.AboutPage })),
)
const TeamPage = lazy(() =>
  import("@/features/team/TeamPage").then((m) => ({ default: m.TeamPage })),
)

function readMockLoggedIn() {
  if (typeof window === "undefined") return false
  return window.sessionStorage.getItem(MOCK_LOGGED_IN_KEY) === "1"
}

function WarmHome() {
  const { locale } = useLocale()
  useEffect(() => {
    let alive = true
    import("@/hooks/useWeather").then((m) => alive && m.prefetchWeather(locale)).catch(() => {})
    return () => {
      alive = false
    }
  }, [locale])
  return null
}

const isHome = (path) => /^(\/myspace)?$/i.test(path.replace(/\/+$/, ""))

function GateContent() {
  const location = useLocation()
  const { instance, inProgress } = useMsal()
  const isMsalAuthenticated = useIsAuthenticated()
  const devAuthBypass = readDevAuthBypass()

  const msalSettling = isMsalConfigured && !devAuthBypass && inProgress !== InteractionStatus.None
  const isAuthenticated =
    devAuthBypass ||
    (isMsalConfigured ? isMsalAuthenticated || !!instance.getActiveAccount() : readMockLoggedIn())

  if (location.pathname === "/login") {
    if (isAuthenticated) return <Navigate to="/myspace" replace />
    return <LoginPage />
  }
  if (isPublicPage(location.pathname)) {
    return publicPagePath(location.pathname) === ABOUT_PATH ? <AboutPage /> : <TeamPage />
  }
  if (msalSettling) return null
  if (!isAuthenticated) return <Navigate to="/login" replace />
  return (
    <>
      {isHome(location.pathname) && <WarmHome />}
      <Suspense fallback={null}>
        <App />
      </Suspense>
    </>
  )
}

export function AuthGate() {
  return (
    <>
      <Suspense fallback={null}>
        <GateContent />
      </Suspense>
      <Toaster richColors position="bottom-right" />
      <UpdatePrompt />
    </>
  )
}
